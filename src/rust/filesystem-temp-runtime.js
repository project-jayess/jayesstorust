export function tempPathRuntime() {
  return `
fn create_temp_path(prefix: &str, suffix: &str, directory: bool) -> std::io::Result<String> {
    use std::io::{Error, ErrorKind};
    let invalid = |text: &str| text.chars().any(|ch| {
        ch.is_control() || matches!(ch, '/' | '\\\\' | ':' | '<' | '>' | '"' | '|' | '?' | '*')
    });
    if invalid(prefix) || invalid(suffix) || suffix.ends_with(['.', ' ']) {
        return Err(Error::new(ErrorKind::InvalidInput, "invalid temporary path prefix or suffix"));
    }
    let root = std::env::temp_dir();
    loop {
        let path = root.join(format!("{prefix}{}{suffix}", uuid_random_v4()));
        let text = path.to_str().ok_or_else(|| {
            Error::new(ErrorKind::InvalidData, "temporary path is not UTF-8")
        })?;
        let created = if directory {
            std::fs::create_dir(&path)
        } else {
            std::fs::OpenOptions::new().write(true).create_new(true).open(&path).map(drop)
        };
        match created {
            Ok(()) => return Ok(text.to_owned()),
            Err(error) if error.kind() == ErrorKind::AlreadyExists => continue,
            Err(error) => return Err(error),
        }
    }
}
`;
}
