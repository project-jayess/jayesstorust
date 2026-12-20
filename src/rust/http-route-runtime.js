export const httpRouteRuntime = `
fn check_http_route(method: &str, path: &str) -> bool {
    if method.is_empty() || !method.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'-') ||
        !path.starts_with('/') || path.contains(['?', '#']) { return false; }
    let mut parameters = std::collections::BTreeSet::new();
    path.split('/').filter_map(|segment| segment.strip_prefix(':')).all(|name| {
        !name.is_empty() && name.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'_') && parameters.insert(name)
    })
}

fn match_http_path<'a>(pattern: &'a str, path: &'a str) -> Option<Vec<(&'a str, &'a str)>> {
    let mut pattern = pattern.split('/');
    let mut path = path.split('/');
    let mut params = Vec::new();
    loop {
        match (pattern.next(), path.next()) {
            (None, None) => return Some(params),
            (Some(expected), Some(actual)) => {
                if let Some(key) = expected.strip_prefix(':') {
                    if actual.is_empty() { return None; }
                    params.push((key, actual));
                } else if expected != actual { return None; }
            }
            _ => return None,
        }
    }
}
`;
