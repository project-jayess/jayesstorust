import { emitThrow } from "./emit-exceptions.js";
import { managedChildRuntime } from "./managed-child-runtime.js";

export function emitSubprocessDuration(timeout, inline = true) {
  if (timeout === undefined) return "None";
  return `{
    ${inline ? managedChildRuntime : ""}
    Some(subprocess_duration(${timeout}).unwrap_or_else(|message| { ${emitThrow("message")} }))
  }`;
}
