import { join } from "jayess:array";
import { replaceAll } from "jayess:string";

export function quote(text) {
  var escaped = replaceAll(text, "\\", "\\\\");
  escaped = replaceAll(escaped, "\"", "\\\"");
  escaped = replaceAll(escaped, "\n", "\\n");
  escaped = replaceAll(escaped, "\r", "\\r");
  escaped = replaceAll(escaped, "\t", "\\t");
  escaped = replaceAll(escaped, "\0", "\\0");
  return join(["\"", escaped, "\""], "");
}

export function rustFunction(moduleIndex, functionIndex) {
  return join(["jayess_fn_", moduleIndex, "_", functionIndex], "");
}

export function rustLocal(index) {
  return join(["jayess_local_", index], "");
}
