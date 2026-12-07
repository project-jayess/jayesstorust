import { emitThrow } from "./emit-exceptions.js";

export function emitClipboard(operation, [input]) {
  const call = {
    "clipboard.readText": "read_text()",
    "clipboard.writeText": `write_text(&(${input}))`,
    "clipboard.clear": "clear()",
  }[operation];
  const error = emitThrow(`format!("${operation}: {}", error)`);
  const checked = `crate::jayess_clipboard::${call}.unwrap_or_else(|error| { ${error} })`;
  return operation === "clipboard.readText" ? `${checked}.map(std::rc::Rc::<str>::from)` : checked;
}
