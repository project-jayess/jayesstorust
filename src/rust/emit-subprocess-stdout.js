import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAccess } from "./emit-json-access.js";

export function emitSubprocessText(operation, bytes, stream) {
  return `std::rc::Rc::<str>::from(String::from_utf8(${bytes}).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation} {}: {}", ${stream}, error)`)}
    }))`;
}

export function emitSubprocessStdout(operation, execute, projection) {
  const text = emitSubprocessText(operation, "output.stdout", '"stdout"');
  const stdout = projection === "bytes" ? emitBytesValue("output.stdout")
    : projection === "jsonValue" ? emitJsonAccess("json.parse", [text]) : text;
  return `let (output, killed, _) = ${execute};
    if killed || !output.status.success() {
      ${emitThrow("String::from_utf8_lossy(&output.stderr)")}
    }
    ${stdout}`;
}
