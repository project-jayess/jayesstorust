import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";

export function emitFilesystemWalk(path, options, complete, operation) {
  return `{
    let path = ${path};
    ${options === undefined ? "" : `let _ = ${options};`}
    let root = std::path::Path::new(&*path);
    if path.is_empty() || root.components().any(|part| part == std::path::Component::ParentDir) {
      ${emitThrow(`"${operation}: expected a nonempty path without parent-directory components"`)}
    }
    let root: std::path::PathBuf = root.components().collect();
    if !${complete("std::fs::symlink_metadata(&root)")}.is_dir() {
      ${emitThrow(`"${operation}: expected a directory root"`)}
    }
    let mut pending = vec![(root, String::new())];
    let mut entries = Vec::new();
    while let Some((directory, prefix)) = pending.pop() {
      for entry in ${complete("std::fs::read_dir(directory)")} {
        let entry = ${complete("entry")};
        let kind = ${complete("entry.file_type()")};
        let path = entry.path();
        let name = ${complete('entry.file_name().into_string().map_err(|_| "entry name is not UTF-8")')};
        let relative = if prefix.is_empty() { name } else { format!("{}/{}", prefix, name) };
        let path_text = ${complete('path.to_str().ok_or("entry path is not UTF-8")')}.to_owned();
        let label = if kind.is_dir() {
          pending.push((path, relative.clone()));
          "directory"
        } else if kind.is_file() { "file" } else { "other" };
        entries.push((relative, path_text, label));
      }
    }
    entries.sort_unstable_by(|left, right| left.0.cmp(&right.0));
    std::rc::Rc::new(entries.into_iter().map(|(relative, path, label)|
      ${emitAggregate(["path", "relative", "label"].map((value) => `std::rc::Rc::<str>::from(${value})`))}
    ).collect::<Vec<_>>())
  }`;
}
