import { join, mutable, push } from "jayess:array";

export function captureValues(bindings) {
  const parts = mutable(["vec!["]);
  for (const binding of bindings) {
    push(parts, binding.writable ? join([binding.target, ".capture(), "], "")
      : join(["runtime::Capture::Value(", binding.target, ".clone()), "], ""));
  }
  push(parts, "]");
  return join(parts, "");
}

export function captureLocals(bindings) {
  const parts = mutable([""]);
  var index = 0;
  for (const binding of bindings) {
    push(parts, join(["let ", binding.target, " = captures[", index, "].", binding.writable ? "slot" : "value", "();\n"], ""));
    index = index + 1;
  }
  return join(parts, "");
}
