export function emitFilesystemTemp(operation, [prefix, suffix], complete) {
  const directory = operation === "fs.tempDirectorySync";
  const create = directory
    ? "std::fs::create_dir(&path)"
    : "std::fs::OpenOptions::new().write(true).create_new(true).open(&path).map(drop)";
  return `{
    let prefix = ${prefix};
    let suffix = ${suffix ?? '""'};
    let root = std::env::temp_dir();
    let create = || -> Result<std::rc::Rc<str>, std::io::Error> {
      let invalid = |text: &str| text.chars().any(|ch| {
        ch.is_control() || matches!(ch, '/' | '\\\\' | ':' | '<' | '>' | '"' | '|' | '?' | '*')
      });
      if invalid(&prefix) || invalid(&suffix) || suffix.ends_with(['.', ' ']) {
        return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, "invalid temporary path prefix or suffix"));
      }
      loop {
        let path = root.join(format!("{}{}{}", prefix, jayess_uuid::Uuid::new_v4(), suffix));
        let text = path.to_str().ok_or_else(|| {
          std::io::Error::new(std::io::ErrorKind::InvalidData, "temporary path is not UTF-8")
        })?;
        match ${create} {
          Ok(()) => return Ok(std::rc::Rc::from(text)),
          Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => continue,
          Err(error) => return Err(error),
        }
      }
    };
    ${complete("create()")}
  }`;
}
