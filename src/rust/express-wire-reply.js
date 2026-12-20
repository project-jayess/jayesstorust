export const expressWireReply = `
type ExpressChunk = std::io::Result<express_hyper::body::Bytes>;
type ExpressChunks = express_tokio::sync::mpsc::Sender<ExpressChunk>;

struct ExpressWireReply {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
    chunks: Option<(express_tokio::sync::mpsc::Receiver<ExpressChunk>, JayessHttpStreamStop)>,
}

impl ExpressWireReply {
    fn new(status: u16, headers: Vec<(String, String)>, body: Vec<u8>) -> Self {
        Self { status, headers, body, chunks: None }
    }

    fn rejection(status: u16) -> Self {
        Self::new(status, vec![("connection".into(), "close".into())], Vec::new())
    }

    fn stream(&mut self) -> (ExpressChunks, std::sync::Arc<std::sync::atomic::AtomicBool>) {
        let (send, receive) = express_tokio::sync::mpsc::channel(1);
        let stop = JayessHttpStreamStop::default();
        let stopped = stop.0.clone();
        self.chunks = Some((receive, stop));
        (send, stopped)
    }

    fn response(self, permit: Option<express_tokio::sync::OwnedSemaphorePermit>,
        uploads: Option<std::sync::Arc<JayessHttpUploads>>) -> express_hyper::Response<ExpressSendBody> {
        let mut builder = express_hyper::Response::builder().status(self.status);
        for (name, value) in self.headers { builder = builder.header(name, value); }
        builder.body(ExpressSendBody { prefix: self.body.into(), chunks: self.chunks, _permit: permit, _uploads: uploads })
            .unwrap_or_else(|_| express_hyper::Response::builder().status(500).body(ExpressSendBody::default()).unwrap())
    }
}

#[derive(Default)]
struct ExpressSendBody {
    prefix: express_hyper::body::Bytes,
    chunks: Option<(express_tokio::sync::mpsc::Receiver<ExpressChunk>, JayessHttpStreamStop)>,
    _permit: Option<express_tokio::sync::OwnedSemaphorePermit>,
    _uploads: Option<std::sync::Arc<JayessHttpUploads>>,
}

impl express_hyper::body::Body for ExpressSendBody {
    type Data = express_hyper::body::Bytes;
    type Error = std::io::Error;

    fn poll_frame(mut self: std::pin::Pin<&mut Self>, context: &mut std::task::Context<'_>)
        -> std::task::Poll<Option<Result<express_hyper::body::Frame<Self::Data>, Self::Error>>> {
        use std::task::Poll;
        if !self.prefix.is_empty() {
            return Poll::Ready(Some(Ok(express_hyper::body::Frame::data(std::mem::take(&mut self.prefix)))));
        }
        let Some((chunks, _)) = &mut self.chunks else { return Poll::Ready(None); };
        chunks.poll_recv(context).map(|chunk| chunk.map(|chunk| chunk.map(express_hyper::body::Frame::data)))
    }

    fn is_end_stream(&self) -> bool { self.prefix.is_empty() && self.chunks.is_none() }

    fn size_hint(&self) -> express_hyper::body::SizeHint {
        if self.chunks.is_some() { return express_hyper::body::SizeHint::default(); }
        express_hyper::body::SizeHint::with_exact(self.prefix.len() as u64)
    }
}
`;
