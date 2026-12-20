import { join } from "jayess:array";

export function localOwnerName(target) { return join(["_owner_", target], ""); }

export function initializeLocal(target, source, writable, tracked = false) {
  const value = writable ? join(["runtime::Slot::new(", source, ")"], "") : source;
  const owner = tracked && !writable
    ? join(["let ", localOwnerName(target), " = runtime::local_owner(&", target, ");\n"], "") : "";
  return join(["let ", target, " = ", value, ";\n", owner], "");
}

export function cloneLocal(target, writable) {
  return join([target, writable ? ".read()" : ".clone()"], "");
}
