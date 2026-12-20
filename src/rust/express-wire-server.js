export const expressWireServer = `
use jayess_express_body as express_body_util;
use jayess_express_hyper as express_hyper;
use jayess_express_tokio as express_tokio;
use jayess_express_hyper_util::rt::{TokioIo, TokioTimer};

#[derive(Clone)]
struct ExpressWireControl {
    port: u16,
    stop: express_tokio::sync::watch::Sender<bool>,
}

impl ExpressWireControl {
    fn close(&self) { self.stop.send_replace(true); }
    fn listening(&self) -> bool { !*self.stop.borrow() }
}

struct ExpressWireServer {
    control: ExpressWireControl,
    incoming: express_tokio::sync::Mutex<express_tokio::sync::mpsc::Receiver<ExpressIncoming>>,
    worker: Option<std::thread::JoinHandle<std::io::Result<()>>>,
}

impl ExpressWireServer {
    fn bind(host: &str, port: u16, tls: Option<jayess_express_tls::TlsAcceptor>, settings: ExpressWireSettings)
        -> std::io::Result<Self> {
        let listener = std::net::TcpListener::bind((host, port))?;
        listener.set_nonblocking(true)?;
        let port = listener.local_addr()?.port();
        let runtime = express_tokio::runtime::Builder::new_current_thread().enable_all().build()?;
        let (requests, incoming) = express_tokio::sync::mpsc::channel(settings.concurrency);
        let slots = std::sync::Arc::new(express_tokio::sync::Semaphore::new(settings.concurrency));
        let (stop, closing) = express_tokio::sync::watch::channel(false);
        let service = std::sync::Arc::new(ExpressWireService { settings, requests, slots });
        let worker = std::thread::Builder::new().name("jayess-express-io".into()).spawn(move || {
            runtime.block_on(async {
                let listener = express_tokio::net::TcpListener::from_std(listener)?;
                express_wire_accept(listener, tls, service, closing).await
            })
        })?;
        Ok(Self { control: ExpressWireControl { port, stop }, incoming: incoming.into(), worker: Some(worker) })
    }

    async fn next(&self) -> Option<ExpressIncoming> {
        let mut closing = self.control.stop.subscribe();
        let incoming = express_tokio::select! {
            biased;
            _ = express_wire_closing(&mut closing) => None,
            request = async { self.incoming.lock().await.recv().await } => request,
        };
        if incoming.is_none() { self.control.close(); }
        incoming
    }

    fn finish(&mut self) -> std::io::Result<()> {
        self.control.close();
        let incoming = self.incoming.get_mut();
        incoming.close();
        while incoming.try_recv().is_ok() {}
        match self.worker.take() {
            Some(worker) => worker.join().map_err(|_| std::io::Error::other("Express transport worker failed"))?,
            None => Ok(()),
        }
    }
}

impl Drop for ExpressWireServer {
    fn drop(&mut self) { let _ = self.finish(); }
}

async fn express_wire_closing(closing: &mut express_tokio::sync::watch::Receiver<bool>) {
    let _ = closing.wait_for(|closed| *closed).await;
}

async fn express_wire_accept(listener: express_tokio::net::TcpListener, tls: Option<jayess_express_tls::TlsAcceptor>,
    service: std::sync::Arc<ExpressWireService>, mut closing: express_tokio::sync::watch::Receiver<bool>) -> std::io::Result<()> {
    let mut connections = express_tokio::task::JoinSet::new();
    let result = loop {
        express_tokio::select! {
            biased;
            _ = express_wire_closing(&mut closing) => break Ok(()),
            _ = connections.join_next(), if !connections.is_empty() => (),
            accepted = listener.accept() => match accepted {
                Ok((socket, peer)) => { connections.spawn(express_wire_socket(socket, peer.ip(), tls.clone(), service.clone(), closing.clone())); }
                Err(error) if matches!(error.kind(), std::io::ErrorKind::ConnectionAborted | std::io::ErrorKind::Interrupted) => (),
                Err(error) => break Err(error),
            },
        }
    };
    drop(listener);
    if express_tokio::time::timeout(service.settings.drain, async {
        while connections.join_next().await.is_some() {}
    }).await.is_err() { connections.shutdown().await; }
    result
}

async fn express_wire_socket(socket: express_tokio::net::TcpStream, peer: std::net::IpAddr,
    tls: Option<jayess_express_tls::TlsAcceptor>, service: std::sync::Arc<ExpressWireService>,
    mut closing: express_tokio::sync::watch::Receiver<bool>) {
    if let Some(tls) = tls {
        let handshake = express_receive_before(service.settings.headers, async { tls.accept(socket).await.map_err(|_| 400_u16) });
        let Ok(socket) = (express_tokio::select! {
            biased;
            _ = express_wire_closing(&mut closing) => return,
            result = handshake => result,
        }) else { return; };
        express_wire_connection(socket, peer, true, service, closing).await;
    } else {
        express_wire_connection(socket, peer, false, service, closing).await;
    }
}

async fn express_wire_connection<T>(socket: T, peer: std::net::IpAddr, secure: bool,
    service: std::sync::Arc<ExpressWireService>, mut closing: express_tokio::sync::watch::Receiver<bool>)
where T: express_tokio::io::AsyncRead + express_tokio::io::AsyncWrite + Unpin {
    let timeout = service.settings.headers;
    let mut builder = express_hyper::server::conn::http1::Builder::new();
    builder.timer(TokioTimer::new()).header_read_timeout((!timeout.is_zero()).then_some(timeout)).half_close(false);
    let handler = express_hyper::service::service_fn(move |request| {
        let service = service.clone();
        async move { Ok::<_, std::convert::Infallible>(service.request(request, peer, secure).await) }
    });
    let mut connection = std::pin::pin!(builder.serve_connection(TokioIo::new(socket), handler));
    express_tokio::select! {
        _ = &mut connection => (),
        _ = express_wire_closing(&mut closing) => {
            connection.as_mut().graceful_shutdown();
            let _ = connection.await;
        }
    }
}
`;
