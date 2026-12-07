import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { tarAppend } from "./tar-append.js";
import { tarDirectoryWrite } from "./tar-directory-write.js";

export function emitTarDirectory(operation, args, extract) {
  const pack = operation === "archive.createTarFromDirectorySync";
  const [first, second, third] = args;
  const option = pack ? second : third;
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const complete = (code) => `${code}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  const root = `let root = ${pack ? first : second};
    ${option === undefined ? "" : `let _ = ${option};`}
    if root.is_empty() { ${fail("expected a nonempty directory path")} }`;
  const open = complete("jayess_cap_std::fs::Dir::open_ambient_dir(root.as_ref(), jayess_cap_std::ambient_authority())");
  if (pack) return `{
    ${root}
    ${tarAppend(operation)}
    let entries = ${emitFilesystem("fs.walkSync", ["root.clone()"], operation)};
    let dir = ${open};
    let mut builder = jayess_tar::Builder::new(Vec::new());
    for entry in entries.iter() {
      let entry = entry.borrow();
      let relative = entry.1.as_ref();
      if !valid_path(relative) { ${fail("invalid entry path")} }
      let info = ${complete("dir.symlink_metadata(relative)")};
      let (directory, mode, data) = if info.is_dir() { (true, 493.0, Vec::new()) }
        else if info.is_file() { (false, 420.0, ${complete("dir.read(relative)")}) }
        else { ${fail("directory contains an unsupported entry")} };
      append_entry(&mut builder, relative, directory, mode, 0.0, &data);
    }
    ${emitBytesValue(complete("builder.into_inner()"))}
  }`;
  return `{
    let bytes = ${first};
    ${root}
    ${tarDirectoryWrite}
    let entries = ${extract("bytes")};
    ${complete("std::fs::create_dir_all(root.as_ref())")};
    let dir = ${open};
    let mut created = Vec::new();
    let result = entries.iter().try_for_each(|entry| {
      let entry = entry.borrow();
      let path = std::path::Path::new(entry.0.as_ref());
      let data = entry.3.borrow();
      write_entry(&dir, path, entry.5.as_ref() == "directory", &data, &mut created)
    });
    if let Err(error) = result {
      for (path, directory) in created.into_iter().rev() {
        let _ = if directory { dir.remove_dir(path) } else { dir.remove_file(path) };
      }
      ${emitThrow(`format!("${operation}: {}", error)`)}
    }
    entries.len() as f64
  }`;
}
