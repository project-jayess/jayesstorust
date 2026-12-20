import { emitDeferredTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitFilesystem } from "./emit-filesystem.js";
import { emitAggregate } from "./emit-object.js";
import { emitTarCreate } from "./emit-tar-create.js";
import { emitTarDirectory } from "./emit-tar-directory.js";
import { tarPath } from "./tar-path.js";
import { tarExtractRuntime } from "./tar-extract-runtime.js";

export function emitArchive(operation, args, types) {
  if (operation.startsWith("deferred.")) {
    return emitDeferredTask(args, (values) => emitArchive(operation.slice("deferred.".length), values, types));
  }
  const [input, rows] = args;
  if (operation === "archive.createTar") return emitTarCreate(input, types[0], operation);
  if (["archive.createTarFromDirectorySync", "archive.extractTarToDirectorySync"].includes(operation)) {
    return emitTarDirectory(operation, args);
  }
  if (operation === "archive.writeTarSync") {
    const write = emitFilesystem("fs.writeBytesSync", ["path", emitTarCreate(rows, types[1], operation)], operation);
    return `{ let path = ${input}; ${write} }`;
  }
  const source = operation === "archive.readTarSync" ? emitFilesystem("fs.readBytesSync", [input], operation) : input;
  return emitTarExtract(source, operation);
}

function emitTarExtract(source, operation) {
  return `{
    ${tarPath} ${tarExtractRuntime}
    let bytes = ${source};
    let entries = tar_extract(&bytes.borrow()).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    std::rc::Rc::new(entries.into_iter().map(|entry| {
      let kind = std::rc::Rc::<str>::from(entry.kind());
      let text = std::str::from_utf8(&entry.bytes).ok().map(std::rc::Rc::<str>::from);
      let size = entry.bytes.len() as f64;
      ${emitAggregate(["std::rc::Rc::<str>::from(entry.path)", "entry.mode as f64", "size",
        emitBytesValue("entry.bytes"), "text", "kind", "entry.mtime as f64"])}
    }).collect::<Vec<_>>())
  }`;
}
