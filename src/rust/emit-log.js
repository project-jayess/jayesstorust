import { emitJson } from "./emit-json.js";

export function emitLog(operation, [first, second], types) {
  if (operation === "log.formatJson") return emitJson(second, types[1], { level: first });
  if (operation === "log.withLevel") return `{
    let level = ${first}; let message = ${second};
    if matches!(level.as_ref(), "warn" | "error") { eprintln!("[{level}] {message}"); }
    else { println!("[{level}] {message}"); }
  }`;
  const level = operation.slice("log.".length);
  const printer = level === "warn" || level === "error" ? "eprintln" : "println";
  return `${printer}!("[${level}] {}", ${first})`;
}
