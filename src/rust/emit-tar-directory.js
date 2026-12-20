import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { treePathRuntime } from "./filesystem-tree-runtime.js";
import { walkTreeRuntime } from "./filesystem-walk-runtime.js";
import { tarPath } from "./tar-path.js";
import { tarAppendRuntime } from "./tar-append-runtime.js";
import { tarExtractRuntime } from "./tar-extract-runtime.js";
import { tarDirectoryRuntime } from "./tar-directory-runtime.js";
import { tarDirectoryWrite } from "./tar-directory-write.js";

export function emitTarDirectory(operation, [first, second, third]) {
  const pack = operation === "archive.createTarFromDirectorySync";
  const option = pack ? second : third;
  const inputs = pack ? `let root = ${first};` : `let bytes = ${first}; let root = ${second};`;
  const run = pack ? "tar_pack_tree(&root)" : "tar_unpack_tree(&bytes.borrow(), &root)";
  return `{
    ${treePathRuntime} ${walkTreeRuntime}
    ${tarPath} ${tarAppendRuntime} ${tarExtractRuntime} ${tarDirectoryWrite} ${tarDirectoryRuntime}
    ${inputs}
    ${option === undefined ? "" : `let _ = ${option};`}
    let output = ${run}.unwrap_or_else(|error| { ${emitThrow(`format!("${operation}: {}", error)`)} });
    ${pack ? emitBytesValue("output") : "output as f64"}
  }`;
}
