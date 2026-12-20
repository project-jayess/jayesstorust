export const runtimeHttpStreaming = `
enum HttpStreamSource {
    Native(JayessHttpRead),
    Local(Callable, &'static str),
}

fn native_http_reader(mut input: impl io::Read + Send + 'static) -> HttpStreamSource {
    HttpStreamSource::Native(Box::new(move |buffer, _| input.read(buffer)))
}

async fn http_stream_chunk(callback: Callable, kind: &str) -> Option<Vec<u8>> {
    let value = await_task(callback.invoke(vec![]), "HTTP stream producer").await;
    if matches!(value, V::Null) { return None; }
    if value_kind(&value) != kind { fault(&format!("HTTP stream producer requires {kind} chunks or null")); }
    Some(http_payload(&value))
}

#[derive(Default)]
struct HttpDemand { requested: bool, wake: Option<Waker> }

async fn wait_http_demand(demand: &std::sync::Mutex<HttpDemand>, worker: &BackgroundResult<io::Result<()>>) -> bool {
    std::future::poll_fn(|context| {
        if worker.ready_at(context.waker()).is_some() { return Poll::Ready(false); }
        let mut state = demand.lock().expect("HTTP body demand");
        if std::mem::take(&mut state.requested) { return Poll::Ready(true); }
        state.wake = Some(context.waker().clone());
        Poll::Pending
    }).await
}

fn wake_http_demand(demand: &std::sync::Mutex<HttpDemand>) {
    let wake = {
        let mut state = demand.lock().expect("HTTP body demand");
        state.requested = true;
        state.wake.take()
    };
    if let Some(wake) = wake { wake.wake(); }
}

impl HttpTransport {
    async fn stream(self, head: HttpReplyData, source: HttpStreamSource, chunk: usize) -> io::Result<()> {
        let (source, local): (JayessHttpRead, _) = match source {
            HttpStreamSource::Native(read) => (read, None),
            HttpStreamSource::Local(callback, kind) => {
                let demand = Arc::new(std::sync::Mutex::new(HttpDemand::default()));
                let wake = demand.clone();
                let (send, chunks) = mpsc::sync_channel(1);
                let mut reader = JayessHttpPullReader { demand: move || wake_http_demand(&wake), chunks, current: Default::default() };
                (Box::new(move |buffer, _| reader.read(buffer)), Some((callback, kind, demand, send)))
            }
        };
        let reader = JayessHttpStreamReader { prefix: io::Cursor::new(head.body), source, chunk, stopped: self.stop.0.clone() };
        let _ = self.reply.send(HttpOutput::Stream(JayessHttpStreamReply { status: head.status, headers: head.headers, reader }));
        if let Some((callback, kind, demand, send)) = local {
            while wait_http_demand(&demand, &self.worker).await {
                let chunk = http_stream_chunk(callback.clone(), kind);
                let Some(bytes) = jayess_http_connected(chunk, |context| self.worker.ready_at(context.waker()).is_some()).await
                    else { break; };
                let end = bytes.is_none();
                if send.try_send(bytes).is_err() || end { break; }
            }
        }
        self.finish(None).await
    }
}
`;
