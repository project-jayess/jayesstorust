const entry = "(Option<std::time::SystemTime>, u64, std::fs::FileType)";
const snapshot = `std::collections::BTreeMap<String, ${entry}>`;
export const watchHandleType = `std::rc::Rc<std::cell::RefCell<Option<(std::path::PathBuf, bool, ${snapshot})>>>`;

export const watchSnapshot = String.raw`
  fn snapshot(root: &std::path::Path, directory: bool) -> std::io::Result<${snapshot}> {
    let mut entries = std::collections::BTreeMap::new();
    let mut record = |path: &std::path::Path| -> std::io::Result<()> {
      let info = match std::fs::symlink_metadata(path) {
        Ok(info) => info,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(error) => return Err(error),
      };
      let path = path.to_str().ok_or_else(|| std::io::Error::other("watched path is not UTF-8"))?;
      let path = if cfg!(windows) { path.replace('\\', "/") } else { path.to_owned() };
      entries.insert(path, (info.modified().ok(), info.len(), info.file_type()));
      Ok(())
    };
    if directory {
      match std::fs::symlink_metadata(root) {
        Ok(info) if info.is_dir() => {}
        Ok(_) => return Ok(entries),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(entries),
        Err(error) => return Err(error),
      }
      match std::fs::read_dir(root) {
        Ok(children) => {
          for child in children { record(&child?.path())?; }
        }
        Err(error) if matches!(error.kind(), std::io::ErrorKind::NotFound | std::io::ErrorKind::NotADirectory) => {}
        Err(error) => return Err(error),
      }
    } else {
      record(root)?;
    }
    Ok(entries)
  }
`;
