export const mimeTable = `
text/html html htm
text/css css
text/javascript js mjs
application/json json
text/plain txt
text/markdown md
text/csv csv
application/toml toml
text/x-ini ini
image/png png
image/jpeg jpg jpeg
image/gif gif
image/svg+xml svg
image/avif avif
image/bmp bmp
audio/mpeg mp3
audio/wav wav
audio/ogg ogg oga
audio/opus opus
audio/flac flac
audio/mp4 m4a
audio/aac aac
video/mp4 mp4
video/webm webm
video/ogg ogv
video/quicktime mov
application/wasm wasm
`;

export const mimeRuntime = `
fn mime_entries() -> impl Iterator<Item = (&'static str, std::str::SplitAsciiWhitespace<'static>)> {
    const TYPES: &str = r#"${mimeTable}"#;
    TYPES.lines().filter_map(|line| {
        let (kind, extensions) = line.split_once(' ')?;
        Some((kind, extensions.split_ascii_whitespace()))
    })
}

fn mime_lookup_path(input: &str) -> &'static str {
    let name = input.trim().rsplit(['/', '\\\\']).next().unwrap_or("");
    let extension = name.rsplit_once('.').map_or(name, |(_, extension)| extension);
    mime_entries().find_map(|(kind, mut extensions)| {
        extensions.any(|item| item.eq_ignore_ascii_case(extension)).then_some(kind)
    }).unwrap_or("application/octet-stream")
}

fn bare_mime(input: &str) -> &str { input.split(';').next().unwrap_or("").trim() }

fn mime_extension_for(input: &str) -> String {
    let media = bare_mime(input);
    let media = if media.eq_ignore_ascii_case("application/javascript") { "text/javascript" } else { media };
    mime_entries().find_map(|(kind, mut extensions)| {
        if kind.eq_ignore_ascii_case(media) { extensions.next() } else { None }
    }).map(|extension| format!(".{extension}")).unwrap_or_default()
}

fn mime_is_text(input: &str) -> bool {
    let media = bare_mime(input).to_ascii_lowercase();
    media.starts_with("text/") || media.ends_with("+json") || media.ends_with("+xml") ||
        matches!(media.as_str(), "application/json" | "application/xml" | "application/javascript" | "application/toml")
}

fn mime_charset_parameter(input: &str) -> String {
    let mut quoted = false;
    let mut escaped = false;
    input.split(|ch| {
        if escaped { escaped = false; return false; }
        if quoted && ch == '\\\\' { escaped = true; return false; }
        if ch == '"' { quoted = !quoted; }
        ch == ';' && !quoted
    }).skip(1).find_map(|parameter| {
        let (key, value) = parameter.split_once('=')?;
        if !key.trim().eq_ignore_ascii_case("charset") { return None; }
        let value = value.trim();
        let value = value.strip_prefix('"').and_then(|value| value.strip_suffix('"')).unwrap_or(value);
        Some(value.to_ascii_lowercase())
    }).unwrap_or_default()
}
`;
