export const urlFields = ["scheme", "host", "path", "query", "fragment"];

export const parseUrlParts = `
fn parse_url(text: &str) -> (&str, &str, &str, &str, &str) {
    let (text, fragment) = text.split_once('#').unwrap_or((text, ""));
    let (text, query) = text.split_once('?').unwrap_or((text, ""));
    let (scheme, rest) = text.split_once(':').filter(|(scheme, _)| {
        let mut bytes = scheme.bytes();
        bytes.next().is_some_and(|byte| byte.is_ascii_alphabetic()) &&
            bytes.all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'+' | b'-' | b'.'))
    }).unwrap_or(("", text));
    let (host, path) = if let Some(authority) = rest.strip_prefix("//") {
        let boundary = authority.find('/').unwrap_or(authority.len());
        authority.split_at(boundary)
    } else { ("", rest) };
    (scheme, host, path, query, fragment)
}
`;

export const formatUrlParts = `
fn format_url(scheme: &str, host: &str, path: &str, query: &str, fragment: &str) -> String {
    let mut text = String::new();
    if !scheme.is_empty() { text.push_str(scheme); text.push(':'); }
    if !host.is_empty() {
        text.push_str("//");
        text.push_str(host);
        if !path.starts_with('/') { text.push('/'); }
    }
    text.push_str(path);
    if !query.is_empty() { text.push('?'); text.push_str(query); }
    if !fragment.is_empty() { text.push('#'); text.push_str(fragment); }
    text
}
`;

export const joinUrlPath = `
fn join_url_path(url: &str, relative: &str) -> String {
    let (scheme, host, path, query, fragment) = parse_url(url);
    let joined = if relative.starts_with('/') { relative.to_owned() } else {
        let directory = path.rfind('/').map_or("", |index| &path[..=index]);
        format!("{directory}{relative}")
    };
    format_url(scheme, host, &joined, query, fragment)
}
`;

export const getUrlQuery = `
fn get_url_query<'a>(url: &'a str, key: &str) -> Option<&'a str> {
    let (_, _, _, query, _) = parse_url(url);
    query.split('&').filter(|part| !part.is_empty()).find_map(|part| {
        let (name, value) = part.split_once('=').unwrap_or((part, ""));
        (name == key).then_some(value)
    })
}
`;

export const setUrlQuery = `
fn set_url_query(url: &str, key: &str, value: &str) -> String {
    let (scheme, host, path, query, fragment) = parse_url(url);
    let replacement = format!("{key}={value}");
    let mut parts: Vec<_> = if query.is_empty() { Vec::new() } else { query.split('&').collect() };
    if let Some(part) = parts.iter_mut().find(|part| {
        !part.is_empty() && part.split_once('=').unwrap_or((part, "")).0 == key
    }) {
        *part = &replacement;
    } else {
        parts.push(&replacement);
    }
    format_url(scheme, host, path, &parts.join("&"), fragment)
}
`;
