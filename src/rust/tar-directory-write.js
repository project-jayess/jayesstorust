export const tarDirectoryWrite = `
  fn make_directory(
    dir: &jayess_cap_std::fs::Dir, path: &std::path::Path, created: &mut Vec<(std::path::PathBuf, bool)>,
  ) -> std::io::Result<()> {
    let mut prefix = std::path::PathBuf::new();
    for segment in path.components() {
      prefix.push(segment.as_os_str());
      match dir.create_dir(&prefix) {
        Ok(()) => created.push((prefix.clone(), true)),
        Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists && dir.symlink_metadata(&prefix)?.is_dir() => {}
        Err(error) => return Err(error),
      }
    }
    Ok(())
  }

  fn write_entry(
    dir: &jayess_cap_std::fs::Dir, path: &std::path::Path, directory: bool, data: &[u8],
    created: &mut Vec<(std::path::PathBuf, bool)>,
  ) -> std::io::Result<()> {
    use std::io::Write;
    if directory { return make_directory(dir, path, created); }
    make_directory(dir, path.parent().unwrap_or_else(|| std::path::Path::new("")), created)?;
    let mut output = dir.open_with(path, jayess_cap_std::fs::OpenOptions::new().write(true).create_new(true))?;
    created.push((path.to_owned(), false));
    output.write_all(data)
  }
`;
