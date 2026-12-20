export const runtimeHttpReply = `
struct HttpReply {
    status: u16,
    headers: BTreeMap<String, String>,
    extra_headers: Vec<(String, String)>,
    body: Vec<u8>,
    ended: bool,
    stream: Option<(HttpStreamSource, usize)>,
}

impl Default for HttpReply {
    fn default() -> Self {
        Self { status: 200, headers: BTreeMap::new(), extra_headers: Vec::new(), body: Vec::new(), ended: false, stream: None }
    }
}

type HttpReplyHandle = RefCell<HttpReply>;

impl NativeOwner for HttpReplyHandle {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        if let Some((HttpStreamSource::Local(callback, _), _)) = &self.borrow().stream {
            pending.extend(callback.owner());
        }
    }
}

impl HttpReply {
    fn require_open(&self, operation: &str) {
        if self.ended { fault(&format!("{operation}: response has ended")); }
    }
}

fn checked_http_status(status: f64) -> u16 {
    if status.fract() != 0.0 || !(200.0..=599.0).contains(&status) { fault("http.setStatus: invalid final status"); }
    status as u16
}

fn put_http_header(headers: &mut BTreeMap<String, String>, name: &str, value: &str) {
    let name = name.to_ascii_lowercase();
    if name.is_empty() || matches!(name.as_str(), "content-length" | "transfer-encoding") ||
        !name.bytes().all(|byte| byte.is_ascii_alphanumeric() || b"!#$%&'*+-.^_\\x60|~".contains(&byte)) ||
        !value.bytes().all(|byte| matches!(byte, b'\\t' | b' '..=b'~')) {
        fault("http.setHeader: invalid or reserved response header");
    }
    headers.insert(name, value.to_owned());
}

fn http_reply(value: &V) -> Rc<HttpReplyHandle> { native_payload(value, "httpReply") }

fn change_http_reply(args: &[V], operation: &str, change: impl FnOnce(&mut HttpReply)) -> V {
    let reply = http_reply(&args[0]);
    let mut reply = reply.borrow_mut();
    reply.require_open(operation);
    change(&mut reply);
    V::Null
}

pub fn http_getStatus(args: Vec<V>) -> V { V::Number(http_reply(&args[0]).borrow().status.into()) }

pub fn http_setStatus(args: Vec<V>) -> V {
    change_http_reply(&args, "http.setStatus", |reply| reply.status = checked_http_status(number(&args[1])))
}

pub fn http_setHeader(args: Vec<V>) -> V {
    change_http_reply(&args, "http.setHeader", |reply| put_http_header(&mut reply.headers, text(&args[1]), text(&args[2])))
}

pub fn http_write(args: Vec<V>) -> V {
    change_http_reply(&args, "http.write", |reply| reply.body.extend(http_payload(&args[1])))
}

pub fn http_end(args: Vec<V>) -> V {
    change_http_reply(&args, "http.end", |reply| {
        if let Some(body) = args.get(1) { reply.body.extend(http_payload(body)); }
        reply.ended = true;
    })
}
`;
