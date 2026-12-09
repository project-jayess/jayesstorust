export const httpDispatchTransport = `
type JayessHttpRequest = jayess_tiny_http::Request;
type JayessHttpBody = std::io::Result<Option<Vec<u8>>>;
type JayessHttpResponse = jayess_tiny_http::Response<std::io::Cursor<Vec<u8>>>;

enum JayessHttpOutput {
    Buffered(JayessHttpResponse),
    Stream(JayessHttpStreamReply),
}

struct JayessHttpTransport {
    body: std::sync::mpsc::Receiver<JayessHttpBody>,
    body_ready: JayessTaskReadiness,
    reply: std::sync::mpsc::Sender<JayessHttpOutput>,
    worker: JayessWorker<std::io::Result<()>>,
}

impl JayessHttpTransport {
    fn start(mut request: JayessHttpRequest, maximum: usize) -> std::io::Result<Self> {
        let (send_body, body) = std::sync::mpsc::channel();
        let (reply, receive_reply) = std::sync::mpsc::channel();
        let ready = std::sync::Arc::new(JayessWorkerReadiness::default());
        let completion = JayessWorkerCompletion(ready.clone());
        let worker = JayessWorker::spawn(move || {
            let body = jayess_read_http_body(&mut request, maximum);
            let oversized = matches!(&body, Ok(None));
            let failed = body.is_err();
            let listening = send_body.send(body).is_ok();
            drop(completion);
            if !listening || failed { return Ok(()); }
            if oversized { return request.respond(jayess_tiny_http::Response::empty(413)); }
            match receive_reply.recv() {
                Ok(JayessHttpOutput::Buffered(response)) => request.respond(response),
                Ok(JayessHttpOutput::Stream(response)) => response.send(request),
                // Dropping an unanswered request sends tiny_http's default error response here.
                Err(_) => Ok(()),
            }
        })?;
        Ok(Self { body, body_ready: JayessTaskReadiness::Worker(ready), reply, worker })
    }

    async fn body(&self) -> JayessHttpBody {
        jayess_wait_local(&self.body_ready).await;
        self.body.try_recv().map_err(std::io::Error::other)?
    }

    async fn finish(self, command: Option<JayessHttpOutput>) -> std::io::Result<()> {
        if let Some(command) = command { let _ = self.reply.send(command); }
        drop(self.reply);
        let ready = JayessTaskReadiness::Worker(self.worker.readiness.clone());
        jayess_wait_local(&ready).await;
        self.worker.join().unwrap_or_else(|error| std::panic::resume_unwind(error))
    }
}

fn jayess_read_http_body(request: &mut JayessHttpRequest, maximum: usize) -> JayessHttpBody {
    use std::io::Read as _;
    if request.body_length().is_some_and(|length| length > maximum) { return Ok(None); }
    let limit = (maximum as u64).saturating_add(1);
    let mut body = Vec::new();
    request.as_reader().take(limit).read_to_end(&mut body)?;
    Ok((body.len() <= maximum).then_some(body))
}
`;
