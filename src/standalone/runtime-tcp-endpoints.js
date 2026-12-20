export const runtimeTcpEndpoints = `
use std::net::{TcpListener, TcpStream, SocketAddr};

type TcpEndpoint<T> = RefCell<Option<T>>;

struct TcpServer {
    socket: TcpEndpoint<TcpListener>,
    handler: RefCell<Option<Callable>>,
    scheduled: Cell<bool>,
    activity: Cell<usize>,
}

impl NativeOwner for TcpServer {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        pending.extend(self.handler.borrow().as_ref().and_then(Callable::owner));
    }
}

fn open_endpoint<T, R>(
    endpoint: &TcpEndpoint<T>, operation: &str, run: impl FnOnce(&mut T) -> io::Result<R>,
) -> io::Result<R> {
    let mut open = endpoint.borrow_mut();
    let endpoint = open.as_mut().unwrap_or_else(|| fault(&format!("{operation}: handle already closed")));
    run(endpoint)
}

fn tcp_socket(socket: TcpStream) -> io::Result<V> {
    socket.set_nonblocking(true)?;
    Ok(V::native_value("tcpSocket", RefCell::new(Some(socket))))
}

fn tcp_server(value: &V) -> Rc<TcpServer> {
    let kind = if value_kind(value) == "tcpCallbackListener" { "tcpCallbackListener" } else { "tcpListener" };
    native_payload(value, kind)
}

fn bind_tcp(args: &[V], handler: Option<Callable>, scheduled: bool, operation: &str) -> V {
    let address = io_result(tcp_address(text(&args[0]), number(&args[1])), operation);
    let socket = io_result(TcpListener::bind(address).and_then(|socket| {
        socket.set_nonblocking(true)?;
        Ok(socket)
    }), operation);
    let kind = if handler.is_some() { "tcpCallbackListener" } else { "tcpListener" };
    let value = V::retained_native(kind, TcpServer {
        socket: RefCell::new(Some(socket)), handler: RefCell::new(handler),
        scheduled: Cell::new(scheduled), activity: Cell::new(0),
    });
    if scheduled { schedule_tcp_server(&tcp_server(&value)); }
    value
}

pub fn net_bind(args: Vec<V>) -> V { bind_tcp(&args, None, false, "net.bind") }

pub fn net_close(args: Vec<V>) -> V {
    let target = &args[0];
    match value_kind(target) {
        "tcpListener" | "tcpCallbackListener" => {
            let server = tcp_server(target);
            server.socket.borrow_mut().take();
            server.handler.borrow_mut().take();
            stop_tcp_schedule(&server);
        }
        "tcpSocket" => { native_payload::<TcpEndpoint<TcpStream>>(target, "tcpSocket").borrow_mut().take(); }
        _ => fault("Expected a TCP listener or socket"),
    }
    V::Null
}

fn tcp_local_addr(value: &V, operation: &str) -> SocketAddr {
    let address = if value_kind(value) == "tcpSocket" {
        let endpoint = native_payload::<TcpEndpoint<TcpStream>>(value, "tcpSocket");
        open_endpoint(&endpoint, operation, |socket| socket.local_addr())
    } else {
        open_endpoint(&tcp_server(value).socket, operation, |server| server.local_addr())
    };
    io_result(address, operation)
}

fn tcp_remote_addr(value: &V, operation: &str) -> SocketAddr {
    let endpoint = native_payload::<TcpEndpoint<TcpStream>>(value, "tcpSocket");
    io_result(open_endpoint(&endpoint, operation, |socket| socket.peer_addr()), operation)
}

pub fn net_localAddress(args: Vec<V>) -> V { V::text(tcp_local_addr(&args[0], "net.localAddress").ip().to_string()) }
pub fn net_localPort(args: Vec<V>) -> V { V::Number(tcp_local_addr(&args[0], "net.localPort").port().into()) }
pub fn net_remoteAddress(args: Vec<V>) -> V { V::text(tcp_remote_addr(&args[0], "net.remoteAddress").ip().to_string()) }
pub fn net_remotePort(args: Vec<V>) -> V { V::Number(tcp_remote_addr(&args[0], "net.remotePort").port().into()) }
pub fn net_isSocket(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "tcpSocket") }
pub fn net_isPollingListener(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "tcpListener") }
`;
