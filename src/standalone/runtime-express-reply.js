export const runtimeExpressReply = `
struct ExpressReplyView(V);

impl NativeOwner for ExpressReplyView {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) { pending.extend(self.0.owner()); }

    fn member(&self, receiver: &V, name: &str) -> Option<V> {
        let (min, max) = match name {
            "status" | "send" | "json" | "sendFile" => (1, 1),
            "set" => (2, 2),
            "end" => (0, 0),
            "redirect" => (1, 2),
            "stream" | "streamText" => (1, 3),
            _ => return None,
        };
        Some(V::closure(vec![Capture::Value(self.0.clone()), Capture::Value(V::text(name)), Capture::Value(receiver.clone())],
            min, max, |captures, args| {
                let method = captures[1].value();
                let method = text(&method);
                let result = express_reply_call(captures[0].value(), method, args);
                if matches!(method, "status" | "set") { captures[2].value() } else { result }
            }))
    }
}

fn express_response(reply: V) -> V {
    V::retained_native("expressReply", ExpressReplyView(reply))
}

fn express_reply_call(reply: V, method: &str, mut args: Vec<V>) -> V {
    args.insert(0, reply);
    match method {
        "status" => http_setStatus(args),
        "set" => http_setHeader(args),
        "end" => http_end(args),
        "send" if matches!(args[1], V::Bytes(_)) => http_sendBytes(args),
        "send" => http_sendText(args),
        "json" => http_sendJson(args),
        "sendFile" => http_sendFile(args),
        "stream" => prepare_http_stream(&args, "express.stream", "application/octet-stream", "bytes"),
        "streamText" => prepare_http_stream(&args, "express.streamText", "text/plain; charset=utf-8", "string"),
        "redirect" => {
            if args.len() == 3 { args.swap(1, 2); }
            http_redirect(args)
        }
        _ => unreachable!("Express response method"),
    }
}

fn express_error_reply(handle: &HttpReplyHandle, status: u16, message: &[u8]) {
    let mut reply = handle.borrow_mut();
    reply.status = status;
    reply.headers.insert("content-type".to_owned(), "text/plain; charset=utf-8".to_owned());
    reply.body = message.to_vec();
    reply.ended = true;
    reply.stream.take();
}
`;
