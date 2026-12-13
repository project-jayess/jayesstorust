import { join } from "jayess:array";

export function initializeLocal(target, source, writable) {
  const value = writable ? join(["runtime::Slot::new(", source, ")"], "") : source;
  return join(["let ", target, " = ", value, ";\n"], "");
}

export function cloneLocal(target, writable) {
  return join([target, writable ? ".read()" : ".clone()"], "");
}
