export const httpStaticPathRuntime = `
fn safe_static_component(segment: &str) -> bool {
    !matches!(segment, "." | "..") && !segment.chars().any(|ch| ch.is_control() || matches!(ch, ':' | '\\\\'))
}

fn static_relative_path(target: &str) -> Option<std::path::PathBuf> {
    let raw = target.split_once('?').map_or(target, |(path, _)| path);
    if !raw.starts_with('/') { return None; }
    let mut encoded = raw.bytes();
    let mut decoded = Vec::with_capacity(raw.len());
    while let Some(byte) = encoded.next() {
        if byte != b'%' { decoded.push(byte); continue; }
        let high = (encoded.next()? as char).to_digit(16)?;
        let low = (encoded.next()? as char).to_digit(16)?;
        let byte = ((high << 4) | low) as u8;
        if matches!(byte, b'.' | b'/' | b'\\\\') { return None; }
        decoded.push(byte);
    }
    let mut path = std::path::PathBuf::new();
    for segment in std::str::from_utf8(&decoded).ok()?.split('/').filter(|segment| !segment.is_empty()) {
        if !safe_static_component(segment) { return None; }
        path.push(segment);
    }
    if path.as_os_str().is_empty() { path.push("."); }
    Some(path)
}
`;
