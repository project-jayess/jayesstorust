import { emitDeferredTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitAggregate } from "./emit-object.js";
import { emitTarCreate } from "./emit-tar-create.js";
import { emitTarDirectory } from "./emit-tar-directory.js";
import { tarPath } from "./tar-path.js";

export function emitArchive(operation, args, types) {
  if (operation.startsWith("deferred.")) {
    return emitDeferredTask(args, (values) => emitArchive(operation.slice("deferred.".length), values, types));
  }
  const [input, rows] = args;
  if (operation === "archive.createTar") return emitTarCreate(input, types[0], operation);
  if (["archive.createTarFromDirectorySync", "archive.extractTarToDirectorySync"].includes(operation)) {
    return emitTarDirectory(operation, args, (source) => emitTarExtract(source, operation));
  }
  if (operation === "archive.writeTarSync") {
    const write = emitFilesystem("fs.writeBytesSync", ["path", emitTarCreate(rows, types[1], operation)], operation);
    return `{ let path = ${input}; ${write} }`;
  }
  const source = operation === "archive.readTarSync" ? emitFilesystem("fs.readBytesSync", [input], operation) : input;
  return emitTarExtract(source, operation);
}

function emitTarExtract(source, operation) {
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const complete = (code) => `${code}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  return `{
    ${tarPath}
    let bytes = ${source};
    let bytes = bytes.borrow();
    if bytes.len() < 1024 || bytes.len() % 512 != 0 ||
        bytes[bytes.len() - 1024..].iter().any(|byte| *byte != 0) { ${fail("invalid tar framing")} }
    let mut archive = jayess_tar::Archive::new(bytes.as_slice());
    let mut paths = std::collections::BTreeSet::new();
    let mut entries = Vec::new();
    for entry in ${complete("archive.entries()")}.raw(true) {
      let mut entry = ${complete("entry")};
      let kind = entry.header().entry_type();
      if !kind.is_file() && !kind.is_dir() { ${fail("unsupported entry type")} }
      let raw = entry.path_bytes();
      let path = ${complete("std::str::from_utf8(&raw)")};
      let path = if kind.is_dir() { path.strip_suffix('/').unwrap_or(path) } else { path };
      if !valid_path(path) || !paths.insert(path.to_owned()) { ${fail("invalid or duplicate entry path")} }
      let path = std::rc::Rc::<str>::from(path);
      let size = entry.size();
      if kind.is_dir() && size != 0 { ${fail("directory entries cannot have a body")} }
      let mode = ${complete("entry.header().mode()")} as f64;
      let mtime = ${complete("entry.header().mtime()")} as f64;
      let mut data = Vec::new();
      ${complete("std::io::Read::read_to_end(&mut entry, &mut data)")};
      if data.len() as u64 != size { ${fail("truncated entry payload")} }
      let text = std::str::from_utf8(&data).ok().map(std::rc::Rc::<str>::from);
      let label = std::rc::Rc::<str>::from(if kind.is_dir() { "directory" } else { "file" });
      entries.push(${emitAggregate(["path", "mode", "size as f64", emitBytesValue("data"), "text", "label", "mtime"])});
    }
    std::rc::Rc::new(entries)
  }`;
}
