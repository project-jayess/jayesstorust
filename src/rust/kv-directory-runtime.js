export const kvDirectoryRuntime = `
  fn kv_directory(path: &str) -> std::io::Result<jayess_cap_std::fs::Dir> {
    if path.is_empty() { return Err(std::io::Error::other("expected a nonempty root path")); }
    std::fs::create_dir_all(path)?;
    jayess_cap_std::fs::Dir::open_ambient_dir(path, jayess_cap_std::ambient_authority())
  }

  fn kv_filename(key: &str) -> std::io::Result<String> {
    if !valid_key(key) { return Err(std::io::Error::other("invalid store key")); }
    Ok(filename(key))
  }

  fn kv_read(dir: &jayess_cap_std::fs::Dir, file: &str) -> std::io::Result<Option<String>> {
    match dir.read_to_string(file) {
      Ok(text) => Ok(Some(text)),
      Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
      Err(error) => Err(error),
    }
  }

  fn kv_has_file(dir: &jayess_cap_std::fs::Dir, file: &str) -> std::io::Result<bool> {
    match dir.symlink_metadata(file) {
      Ok(info) => Ok(info.is_file()),
      Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(false),
      Err(error) => Err(error),
    }
  }

  fn kv_delete(dir: &jayess_cap_std::fs::Dir, file: &str) -> std::io::Result<bool> {
    match dir.remove_file(file) {
      Ok(()) => Ok(true),
      Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(false),
      Err(error) => Err(error),
    }
  }

  fn kv_list_keys(dir: &jayess_cap_std::fs::Dir) -> std::io::Result<Vec<String>> {
    let mut keys = Vec::new();
    for entry in dir.entries()? {
      let entry = entry?;
      if entry.file_type()?.is_file() {
        keys.extend(entry.file_name().to_str().and_then(decode_key));
      }
    }
    keys.sort_unstable();
    Ok(keys)
  }
`;
