export const runtimeHttpSend = `
fn http_response_settings(reply: &HttpReply, options: Option<&V>, fallback: &str) -> (u16, BTreeMap<String, String>) {
    let mut status = reply.status;
    let mut headers = reply.headers.clone();
    if let Some(options) = options {
        let V::Record(options) = options else { fault("HTTP send options require a fixed object"); };
        let options = options.borrow();
        if options.keys().any(|name| !matches!(name.as_str(), "status" | "headers" | "contentType")) {
            fault("Invalid HTTP send option");
        }
        if let Some(value) = options.get("status") { status = checked_http_status(number(value)); }
        if let Some(value) = options.get("headers") {
            with_object_fields(value, |fields| {
                for (key, value) in fields { put_http_header(&mut headers, key, text(value)); }
            });
        }
        if let Some(value) = options.get("contentType") { put_http_header(&mut headers, "content-type", text(value)); }
    }
    headers.entry("content-type".to_owned()).or_insert_with(|| fallback.to_owned());
    (status, headers)
}

fn buffered_http_send(args: &[V], operation: &str, mime: &str, body: impl FnOnce() -> Vec<u8>) -> V {
    change_http_reply(args, operation, |reply| {
        let (status, headers) = http_response_settings(reply, args.get(2), mime);
        let body = body();
        reply.status = status;
        reply.headers = headers;
        reply.body.extend(body);
        reply.ended = true;
    })
}

pub fn http_sendText(args: Vec<V>) -> V {
    buffered_http_send(&args, "http.sendText", "text/plain; charset=utf-8", || http_payload(&args[1]))
}
pub fn http_sendBytes(args: Vec<V>) -> V {
    buffered_http_send(&args, "http.sendBytes", "application/octet-stream", || http_payload(&args[1]))
}
pub fn http_sendJson(args: Vec<V>) -> V {
    buffered_http_send(&args, "http.sendJson", "application/json", || http_payload(&json_stringify(vec![args[1].clone()])))
}
pub fn http_sendFile(args: Vec<V>) -> V {
    let path = text(&args[1]);
    buffered_http_send(&args, "http.sendFile", mime_lookup_path(path), || io_result(std::fs::read(path), "http.sendFile"))
}

pub fn http_notFound(args: Vec<V>) -> V {
    let body = args.get(1).cloned().unwrap_or_else(|| V::text("Not Found"));
    http_sendText(vec![args[0].clone(), body, V::record(vec![("status", V::Number(404.0))])])
}

pub fn http_redirect(args: Vec<V>) -> V {
    let status = args.get(2).map_or(302.0, number);
    if ![301.0, 302.0, 303.0, 307.0, 308.0].contains(&status) { fault("http.redirect: invalid redirect status"); }
    let headers = V::record(vec![("location", args[1].clone())]);
    http_sendText(vec![args[0].clone(), V::text(""), V::record(vec![("status", V::Number(status)), ("headers", headers)])])
}

fn prepare_http_stream(args: &[V], operation: &str, mime: &str, kind: &'static str) -> V {
    if matches!(&args[1], V::Callable(_)) { check_write(&args[0], &args[1]); }
    change_http_reply(args, operation, |reply| {
        let (status, headers) = http_response_settings(reply, args.get(2), mime);
        let size = args.get(3).map_or(8192.0, number);
        if size.fract() != 0.0 || size < 1.0 || size >= usize::MAX as f64 {
            fault(&format!("{operation}: expected a positive whole chunk size in range"));
        }
        let source = http_stream_source(&args[1], operation, kind);
        reply.stream = Some((source, size as usize));
        reply.status = status;
        reply.headers = headers;
        reply.ended = true;
    })
}

fn stream_http_send(args: Vec<V>, operation: &'static str, mime: &'static str, kind: &'static str) -> V {
    captured_task(args, move |args| async move { prepare_http_stream(&args, operation, mime, kind) })
}

pub fn http_sendTextStream(args: Vec<V>) -> V {
    stream_http_send(args, "http.sendTextStream", "text/plain; charset=utf-8", "string")
}
pub fn http_sendBytesStream(args: Vec<V>) -> V {
    stream_http_send(args, "http.sendBytesStream", "application/octet-stream", "bytes")
}
`;
