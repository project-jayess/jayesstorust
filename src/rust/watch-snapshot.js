const entry = "(Option<std::time::SystemTime>, u64, std::fs::FileType)";
const snapshot = `std::collections::BTreeMap<String, ${entry}>`;
const watchState = `(std::path::PathBuf, bool, ${snapshot})`;
export const watchHandleType = `std::rc::Rc<std::cell::RefCell<Option<${watchState}>>>`;

export const watchRuntime = `
  type WatchState = ${watchState};

  fn watch_snapshot(root: &std::path::Path, directory: bool) -> std::io::Result<${snapshot}> {
    let mut entries = std::collections::BTreeMap::new();
    let mut record = |path: &std::path::Path| -> std::io::Result<()> {
      let info = match std::fs::symlink_metadata(path) {
        Ok(info) => info,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
        Err(error) => return Err(error),
      };
      let path = path.to_str().ok_or_else(|| std::io::Error::other("watched path is not UTF-8"))?;
      let path = if cfg!(windows) { path.replace('\\\\', "/") } else { path.to_owned() };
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

  fn watch_open(path: &str) -> std::io::Result<WatchState> {
    use std::io::{Error, ErrorKind};
    if path.is_empty() { return Err(Error::other("expected a nonempty path")); }
    let root = std::path::absolute(path)?;
    let directory = match std::fs::symlink_metadata(&root) {
      Ok(info) => info.is_dir(),
      Err(error) if error.kind() == ErrorKind::NotFound => false,
      Err(error) => return Err(error),
    };
    let entries = watch_snapshot(&root, directory)?;
    Ok((root, directory, entries))
  }

  fn watch_changes(state: &mut Option<WatchState>) -> std::io::Result<Vec<(&'static str, String)>> {
    let Some((root, directory, previous)) = state else {
      return Err(std::io::Error::other("watcher is closed"));
    };
    let current = watch_snapshot(root, *directory)?;
    let paths: std::collections::BTreeSet<_> = previous.keys().chain(current.keys()).collect();
    let mut events = Vec::new();
    for path in paths {
      let kind = match (previous.get(path), current.get(path)) {
        (None, Some(_)) => "create",
        (Some(_), None) => "remove",
        (Some(old), Some(new)) if old != new => "modify",
        _ => continue,
      };
      events.push((kind, path.clone()));
    }
    *previous = current;
    Ok(events)
  }
`;
