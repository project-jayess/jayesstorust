export const runtimeHttpTransport = `
use std::io::Read as _;
use std::sync::atomic::AtomicBool;

type JayessHttpRead = Box<dyn FnMut(&mut [u8], &AtomicBool) -> io::Result<usize> + Send>;

enum HttpOutput {
    Buffered(jayess_tiny_http::Response<io::Cursor<Vec<u8>>>),
    Stream(JayessHttpStreamReply),
}

struct HttpTransport {
    body: BackgroundResult<JayessHttpBody>,
    reply: mpsc::Sender<HttpOutput>,
    worker: BackgroundResult<io::Result<()>>,
    stop: JayessHttpStreamStop,
}

impl HttpTransport {
    fn start(mut request: JayessHttpRequest, maximum: usize) -> io::Result<Self> {
        let body = BackgroundResult::default();
        let send_body = body.clone();
        let (reply, receive_reply) = mpsc::channel();
        let worker = BackgroundResult::start(move || {
            let body = jayess_read_http_body(&mut request, maximum);
            let rejection = match &body { Ok(JayessHttpContent::Reject(code)) => Some(*code), _ => None };
            let failed = body.is_err();
            send_body.finish(body);
            if failed { return Ok(()); }
            if let Some(code) = rejection { return request.respond(jayess_tiny_http::Response::empty(code)); }
            match receive_reply.recv() {
                Ok(HttpOutput::Buffered(response)) => request.respond(response),
                Ok(HttpOutput::Stream(response)) => response.send(request),
                Err(_) => Ok(()),
            }
        })?;
        Ok(Self { body, reply, worker, stop: JayessHttpStreamStop::default() })
    }

    async fn finish(self, output: Option<HttpOutput>) -> io::Result<()> {
        if let Some(output) = output { let _ = self.reply.send(output); }
        drop(self.reply);
        self.worker.wait(None, None).await
    }
}
`;
