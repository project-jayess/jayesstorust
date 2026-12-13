import { join } from "jayess:array";
import { replaceAll } from "jayess:string";

export function quote(text) {
  var escaped = replaceAll(text, "\\", "\\\\");
  escaped = replaceAll(escaped, "\"", "\\\"");
  escaped = replaceAll(escaped, "\n", "\\n");
  escaped = replaceAll(escaped, "\r", "\\r");
  escaped = replaceAll(escaped, "\t", "\\t");
  escaped = replaceAll(escaped, "\b", "\\x08");
  escaped = replaceAll(escaped, "\f", "\\x0c");
  escaped = replaceAll(escaped, "\v", "\\x0b");
  escaped = replaceAll(escaped, "\0", "\\0");
  return join(["\"", escaped, "\""], "");
}

export function rustFunction(moduleIndex, functionIndex) {
  return join(["jayess_fn_", moduleIndex, "_", functionIndex], "");
}

export function rustClassMethod(target, offset) {
  return join([target, "_method_", offset], "");
}

export function rustLocal(index) {
  return join(["jayess_local_", index], "");
}

export function rustGlobal(moduleIndex, bindingIndex) {
  return join(["jayess_global_", moduleIndex, "_", bindingIndex], "");
}

export function rustInitializer(moduleIndex) {
  return join(["jayess_init_", moduleIndex], "");
}
