export const configFormatRuntime = `
fn config_file_format(path: &str) -> Option<&'static str> {
    let path = std::path::Path::new(path);
    if path.file_name().and_then(|name| name.to_str()).is_some_and(|name| name.eq_ignore_ascii_case(".env")) {
        return Some("env");
    }
    match path.extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "json" => Some("json"),
        "toml" => Some("toml"),
        "ini" => Some("ini"),
        "env" => Some("env"),
        _ => None,
    }
}
`;
