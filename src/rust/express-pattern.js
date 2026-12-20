export const expressPatternRuntime = `
#[derive(Clone)]
struct ExpressPattern {
    path: String,
    tail: Option<(String, bool)>,
}

impl ExpressPattern {
    fn parse(method: &str, path: &str) -> Option<Self> {
        if !path.starts_with('/') { return None; }
        let optional = path.rsplit_once("{/:").and_then(|(base, name)| {
            name.strip_suffix('}').map(|name| (base, name, false))
        });
        let tail = optional.or_else(|| {
            let (base, last) = path.rsplit_once('/')?;
            if let Some(name) = last.strip_prefix('*') { return Some((base, name, true)); }
            Some((base, last.strip_prefix(':')?.strip_suffix('?')?, false))
        });
        let (base, tail) = match tail {
            Some((base, name, many)) => {
                if name.contains('/') || !check_http_route(method, &format!("{base}/:{name}")) { return None; }
                (base, Some((name.to_owned(), many)))
            }
            None => (path, None),
        };
        let base = if base.is_empty() { "/" } else { base };
        if base.contains(['*', '{', '}']) || !check_http_route(method, base) { return None; }
        Some(Self { path: base.to_owned(), tail })
    }

    fn capture<'a>(&'a self, path: &'a str) -> Option<Vec<(&'a str, &'a str)>> {
        let Some((name, many)) = &self.tail else { return match_http_path(&self.path, path); };
        if !many {
            if let Some(params) = match_http_path(&self.path, path) { return Some(params); }
        }
        let base_segments = self.path.strip_prefix('/').filter(|base| !base.is_empty())
            .map_or(0, |base| base.split('/').count());
        let (offset, _) = path.match_indices('/').nth(base_segments)?;
        let value = &path[offset + 1..];
        if value.is_empty() || (!many && value.contains('/')) { return None; }
        let prefix = if offset == 0 { "/" } else { &path[..offset] };
        let mut params = match_http_path(&self.path, prefix)?;
        params.push((name, value));
        Some(params)
    }
}

fn express_prefix(input: &str) -> Option<String> {
    if !input.starts_with('/') || input.contains(['?', '#', '*', '{', '}']) ||
        input.split('/').any(|segment| segment.starts_with(':')) { return None; }
    Some(input.trim_end_matches('/').to_owned())
}

fn express_prefix_len(path: &str, prefix: &str) -> Option<usize> {
    if prefix.is_empty() { return Some(0); }
    let remaining = path.strip_prefix(prefix)?;
    (remaining.is_empty() || remaining.starts_with('/')).then_some(prefix.len())
}
`;
