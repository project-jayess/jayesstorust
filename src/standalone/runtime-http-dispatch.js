export const runtimeHttpDispatch = `
struct HttpReplyGuard(Rc<HttpReplyHandle>);

impl Drop for HttpReplyGuard {
    fn drop(&mut self) {
        let mut reply = self.0.borrow_mut();
        reply.ended = true;
        reply.headers.clear();
        reply.extra_headers.clear();
        reply.body = Vec::new();
        reply.stream.take();
    }
}

struct HttpReplyData {
    status: u16,
    headers: Vec<jayess_tiny_http::Header>,
    body: Vec<u8>,
}

fn collect_http_reply(handle: &HttpReplyHandle) -> (HttpReplyData, Option<(HttpStreamSource, usize)>) {
    let mut reply = handle.borrow_mut();
    reply.ended = true;
    let body = std::mem::take(&mut reply.body);
    let headers = std::mem::take(&mut reply.headers).into_iter().chain(std::mem::take(&mut reply.extra_headers)).map(|(name, value)| {
        jayess_tiny_http::Header::from_bytes(name, value).unwrap_or_else(|_| fault("http.dispatch: invalid response header"))
    }).collect::<Vec<_>>();
    (HttpReplyData { status: reply.status, headers, body }, reply.stream.take())
}

fn receive_http_request(server: &HttpServer) -> io::Result<JayessHttpRequest> {
    let listener = server.listener.borrow();
    let listener = listener.as_ref().ok_or_else(|| io::Error::other("server is closed"))?;
    listener.try_recv()?.ok_or_else(|| io::ErrorKind::WouldBlock.into())
}

async fn dispatch_http(server: Rc<HttpServer>) -> io::Result<()> {
    let operation = "http.dispatch";
    let request = poll_network(operation, None, || receive_http_request(&server)).await;
    let handler = server.handler.borrow().clone().unwrap_or_else(|| fault("http.dispatch: server is closed"));
    let url = V::text(request.url());
    let method = V::text(request.method().as_str());
    let headers = http_text_headers(request.headers().iter().map(|header| (
        header.field.as_str().as_str().to_ascii_lowercase(), header.value.as_str().to_owned(),
    )).collect());
    let transport = HttpTransport::start(request, server.maximum)?;
    let JayessHttpContent::Ready(body) = transport.body.clone().wait(None, None).await? else { return transport.finish(None).await; };
    let input = V::record(vec![("method", method), ("url", url), ("headers", headers), ("body", V::bytes(body)),
        ("params", V::dictionary(BTreeMap::new()))]);
    let output = V::retained_native("httpReply", RefCell::new(HttpReply::default()));
    let reply = HttpReplyGuard(http_reply(&output));
    let result = jayess_catch_future(invoke_http_handler(handler, vec![input, output], operation)).await;
    if let Err(error) = result {
        drop(reply);
        let response = jayess_tiny_http::Response::from_data(Vec::<u8>::new()).with_status_code(500);
        let _ = transport.finish(Some(HttpOutput::Buffered(response))).await;
        std::panic::resume_unwind(error);
    }
    let (head, stream) = collect_http_reply(&reply.0);
    drop(reply);
    if let Some((source, chunk)) = stream {
        transport.stream(head, source, chunk).await
    } else {
        let mut response = jayess_tiny_http::Response::from_data(head.body).with_status_code(head.status);
        for header in head.headers { response.add_header(header); }
        transport.finish(Some(HttpOutput::Buffered(response))).await
    }
}

pub fn http_dispatch(args: Vec<V>) -> V {
    captured_task(args, |args| async move {
        io_result(dispatch_http(http_server(&args[0])).await, "http.dispatch");
        V::Null
    })
}
`;
