import { percentDecoder } from "./emit-percent-codec.js";

export const staticPath = `
  let safe_component = |segment: &str| !matches!(segment, "." | "..") &&
    !segment.chars().any(|ch| ch.is_control() || matches!(ch, ':' | '\\\\'));
  let relative_path = move |target: &str| {
    let raw = target.split_once('?').map_or(target, |(path, _)| path);
    if !raw.starts_with('/') || raw.as_bytes().windows(3).any(|bytes|
      bytes[0] == b'%' && matches!(
        (bytes[1].to_ascii_lowercase(), bytes[2].to_ascii_lowercase()),
        (b'2', b'e' | b'f') | (b'5', b'c')
      )
    ) { return None; }
    let decode = ${percentDecoder("http.serveStatic")};
    let decoded = std::panic::catch_unwind(|| decode(raw)).ok()?;
    let mut path = std::path::PathBuf::new();
    for segment in decoded.split('/').filter(|segment| !segment.is_empty()) {
      if !safe_component(segment) { return None; }
      path.push(segment);
    }
    if path.as_os_str().is_empty() { path.push("."); }
    Some(path)
  };
`;
