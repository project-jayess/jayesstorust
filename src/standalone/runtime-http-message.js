export function runtimeHttpMessage() {
  return `
fn http_field(value: &V, field: &str) -> V {
    with_object_fields(value, |fields| fields.get(field).cloned())
        .unwrap_or_else(|| fault(&format!("HTTP message requires field '{field}'")))
}

fn http_text_headers(headers: BTreeMap<String, String>) -> V {
    V::dictionary(headers.into_iter().map(|(name, value)| (name, V::text(value))).collect())
}

fn http_payload(value: &V) -> Vec<u8> {
    match value {
        V::Text(value) => value.as_bytes().to_vec(),
        V::Bytes(bytes) => bytes.borrow().clone(),
        _ => fault("Expected text or bytes for HTTP body"),
    }
}

pub fn http_method(args: Vec<V>) -> V { http_field(&args[0], "method") }
pub fn http_path(args: Vec<V>) -> V { http_url(args) }
pub fn http_url(args: Vec<V>) -> V { http_field(&args[0], "url") }
pub fn http_headers(args: Vec<V>) -> V { http_field(&args[0], "headers") }
pub fn http_params(args: Vec<V>) -> V { http_field(&args[0], "params") }
pub fn http_body(args: Vec<V>) -> V { http_field(&args[0], "body") }
pub fn http_bytes(args: Vec<V>) -> V { http_body(args) }

fn request_header(input: &V, name: &str) -> V {
    let headers = http_field(input, "headers");
    with_object_fields(&headers, |fields| fields.get(&name.to_ascii_lowercase()).cloned().unwrap_or(V::Null))
}

pub fn http_header(args: Vec<V>) -> V { request_header(&args[0], text(&args[1])) }

fn http_target<R>(request: &V, read: impl FnOnce(&str, &str) -> R) -> R {
    let target = http_field(request, "url");
    let target = text(&target);
    let (path, query) = target.split_once('?').unwrap_or((target, ""));
    read(path, query)
}

pub fn http_pathname(args: Vec<V>) -> V { http_target(&args[0], |path, _| V::text(path)) }
pub fn http_query(args: Vec<V>) -> V { http_target(&args[0], |_, query| querystring_parse(vec![V::text(query)])) }
pub fn http_queryParam(args: Vec<V>) -> V { object_get(vec![http_query(vec![args[0].clone()]), args[1].clone()]) }

fn checked_http_body(args: &[V], operation: &str) -> V {
    let body = http_field(&args[0], "body");
    if let Some(options) = args.get(1) {
        with_object_fields(options, |fields| {
            if fields.keys().any(|key| key != "maxBytes") { fault("Invalid HTTP body option"); }
            if let Some(limit) = fields.get("maxBytes") {
                let limit = number(limit);
                if limit.fract() != 0.0 || !(0.0..=9_007_199_254_740_991.0).contains(&limit) {
                    fault(&format!("{operation}: expected a nonnegative whole maxBytes"));
                }
                if borrow_bytes(&body).len() as u64 > limit as u64 { fault(&format!("{operation}: request body exceeds maxBytes")); }
            }
        });
    }
    body
}

pub fn http_bodyBytes(args: Vec<V>) -> V { checked_http_body(&args, "http.bodyBytes") }
pub fn http_collectBody(args: Vec<V>) -> V { checked_http_body(&args, "http.collectBody") }
pub fn http_bodyText(args: Vec<V>) -> V { bytes_toUtf8(vec![checked_http_body(&args, "http.bodyText")]) }
pub fn http_text(args: Vec<V>) -> V { bytes_toUtf8(vec![http_body(args)]) }
pub fn http_json(args: Vec<V>) -> V { json_parse(vec![http_text(args)]) }
pub fn http_textBody(args: Vec<V>) -> V { arg(&args, 0) }
pub fn http_bytesBody(args: Vec<V>) -> V { arg(&args, 0) }
pub fn http_jsonBody(args: Vec<V>) -> V { json_stringify(args) }
`;
}
