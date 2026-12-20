import { emitThrow } from "./emit-exceptions.js";
import { tarPath } from "./tar-path.js";
import { tarAppendRuntime } from "./tar-append-runtime.js";

export function tarAppend(operation) {
  return `${tarPath} ${tarAppendRuntime}
    fn append_entry(
      builder: &mut jayess_tar::Builder<Vec<u8>>, path: &str, directory: bool, mode: f64, mtime: f64, data: &[u8],
    ) {
      tar_append(builder, path, directory, mode, mtime, data).unwrap_or_else(|error| {
        ${emitThrow(`format!("${operation}: {}", error)`)}
      });
    }
  `;
}
