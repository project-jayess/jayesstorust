use jayess_browser_http::Uri;

pub(crate) fn packaged_origin(scheme: &str) -> String {
    if cfg!(windows) {
        format!("https://{scheme}.app")
    } else {
        format!("{scheme}://app")
    }
}

pub(crate) fn origin(uri: &Uri) -> Option<String> {
    let scheme = uri.scheme_str()?.to_ascii_lowercase();
    let authority = uri.authority()?;
    let host = authority.host().to_ascii_lowercase();
    if host.is_empty() {
        return None;
    }
    let default_port = match scheme.as_str() {
        "http" => Some(80),
        "https" => Some(443),
        _ => None,
    };
    let port = authority.port_u16();
    if authority.port().is_some() && port.is_none() {
        return None;
    }
    Some(match port.filter(|value| Some(*value) != default_port) {
        Some(port) => format!("{scheme}://{host}:{port}"),
        None => format!("{scheme}://{host}"),
    })
}
