import { get, kind, keys, items, asString } from "jayess:json";
import { mutable, pop, push, length } from "jayess:array";
import { startsWith } from "jayess:string";

function collectTargets(value, targets) {
  const type = kind(value);
  if (type === "string") {
    const target = asString(value);
    if (target !== null) { push(targets, target); }
  } else if (type === "array") {
    for (const item of items(value)) { collectTargets(item, targets); }
  } else if (type === "object") {
    const previous = length(targets);
    for (const condition of ["jayess", "import", "default"]) {
      const item = get(value, condition);
      if (item !== null) { collectTargets(item, targets); }
      if (length(targets) > previous) { return; }
    }
  }
}

export function exportTargets(value, key) {
  const targets = mutable([""]);
  pop(targets);
  if (kind(value) === "object") {
    const explicit = get(value, key);
    if (explicit !== null) {
      collectTargets(explicit, targets);
      return targets;
    }
    for (const name of keys(value)) {
      if (name === "." || startsWith(name, "./")) { return targets; }
    }
  }
  if (key === ".") { collectTargets(value, targets); }
  return targets;
}
