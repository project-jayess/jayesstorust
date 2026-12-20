export const runtimeExpressDispatch = `
struct ExpressLayers(Vec<ExpressLayer<Callable>>);

impl NativeOwner for ExpressLayers {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        express_enqueue_layers(&self.0, pending);
    }
}

async fn express_dispatch_request(layers: &[ExpressLayer<Callable>], incoming: ExpressIncoming, timeout: std::time::Duration) {
    let ExpressIncoming { method, target, headers, body, client, mut reply } = incoming;
    let request = V::record(vec![("method", V::text(&method)), ("url", V::text(&target)), ("headers", http_text_headers(headers)),
        ("body", V::bytes(body)), ("params", V::dictionary(BTreeMap::new()))]);
    let output = V::retained_native("httpReply", RefCell::new(HttpReply::default()));
    let handle = http_reply(&output);
    let guard = HttpReplyGuard(handle.clone());
    let connection = ExpressStandaloneConnection { request, handle, output: express_response(output) };
    let future = express_dispatch(layers, &method, &target, client, &connection);
    match express_live_handler(future, timeout, &mut reply, |time| suspend_task(Some(time), None)).await {
        None => return,
        Some(false) => { connection.reset(504); connection.finish(504, b"Handler deadline exceeded"); }
        Some(true) => (),
    }
    let (response, stream) = {
        let mut output = guard.0.borrow_mut();
        let headers = std::mem::take(&mut output.headers).into_iter().chain(std::mem::take(&mut output.extra_headers)).collect();
        (ExpressWireReply::new(output.status, headers, std::mem::take(&mut output.body)), output.stream.take())
    };
    drop(guard);
    let stream = stream.map(|(source, chunk)| match source {
        HttpStreamSource::Native(read) => ExpressStream::Native(read, chunk),
        HttpStreamSource::Local(callback, kind) => ExpressStream::Local(Box::new(move || {
            let callback = callback.clone();
            Box::pin(async move { http_stream_chunk(callback, kind).await })
        }), chunk),
    });
    express_send_reply(reply, response, stream, method == "HEAD").await;
}

struct ExpressStandaloneConnection {
    request: V,
    handle: Rc<HttpReplyHandle>,
    output: V,
}

impl ExpressConnection<Callable> for ExpressStandaloneConnection {
    fn ended(&self) -> bool { self.handle.borrow().ended }
    fn status(&self) -> u16 { self.handle.borrow().status }
    fn header(&self, name: &str) -> Option<ExpressText> {
        match request_header(&self.request, name) { V::Text(value) => Some(value), _ => None }
    }
    fn set_header(&self, name: &str, value: &str) {
        self.handle.borrow_mut().headers.insert(name.to_owned(), value.to_owned());
    }
    fn add_header(&self, name: &str, value: &str) {
        self.handle.borrow_mut().extra_headers.push((name.to_owned(), value.to_owned()));
    }

    fn reset(&self, status: u16) {
        let mut reply = self.handle.borrow_mut();
        let mut headers = std::mem::take(&mut reply.headers);
        let mut extra_headers = std::mem::take(&mut reply.extra_headers);
        headers.retain(|name, _| express_keep_error_header(name));
        extra_headers.retain(|(name, _)| express_keep_error_header(name));
        *reply = HttpReply { status, headers, extra_headers, ..HttpReply::default() };
    }

    fn finish(&self, status: u16, message: &[u8]) {
        express_error_reply(&self.handle, status, message);
    }

    fn parse(&self, parser: ExpressBodyParser) -> Result<ExpressParsedBody, String> {
        let V::Text(mime) = request_header(&self.request, "content-type") else { return Ok(None); };
        if !parser.accepts(&mime) { return Ok(None); }
        let body = http_field(&self.request, "body");
        let bytes = borrow_bytes(&body);
        parser.parse(&bytes).map(Some).ok_or_else(|| "Invalid request body".into())
    }

    async fn call(&self, handler: &Callable, view: ExpressRequestView<'_>, error: Option<&str>) -> Result<ExpressFlow, String> {
        let params = view.params.iter().map(|&(name, value)| (name.to_owned(), V::text(value))).collect();
        let query = view.query.iter().map(|(name, value)| (name.clone(), V::text(value))).collect();
        let (form, files) = express_upload_view(view.uploads);
        let input = V::record(vec![("method", http_field(&self.request, "method")), ("url", V::Text(view.url)),
            ("headers", http_field(&self.request, "headers")), ("body", http_field(&self.request, "body")),
            ("params", V::dictionary(params)), ("baseUrl", V::text(view.base)), ("originalUrl", V::text(view.original)),
            ("parsedBody", view.parsed.map_or(V::Null, V::Json)), ("query", V::dictionary(query)),
            ("locals", express_context(view.locals)), ("get", express_get_header(self.request.clone())),
            ("session", view.session.map_or(V::Null, express_session_context)), ("form", form), ("files", files)]);
        let mut args = Vec::with_capacity(4);
        args.extend(error.map(V::text));
        args.extend([input, self.output.clone()]);
        let next = handler.accepts(args.len() + 1).then(|| Rc::new(std::cell::Cell::new(false)));
        if let Some(marker) = &next {
            let marker = V::native_shared("expressNext", marker.clone());
            args.push(V::closure(vec![Capture::Value(marker)], 0, 0, |captures, _| {
                native_payload::<std::cell::Cell<bool>>(&captures[0].value(), "expressNext").set(true);
                V::Null
            }));
        }
        jayess_catch_future(invoke_http_handler(handler.clone(), args, "express handler")).await.map_err(|payload| {
            if let Ok(V::Text(message)) = caught(payload) { message.to_string() } else { "Internal Server Error".into() }
        })?;
        Ok(match next {
            Some(marker) if marker.get() => ExpressFlow::Continue,
            Some(_) => ExpressFlow::Stop,
            None => ExpressFlow::Automatic,
        })
    }
}
`;
