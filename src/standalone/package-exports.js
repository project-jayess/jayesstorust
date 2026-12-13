import { get, kind, keys, items, asString } from "jayess:json";
import { mutable, pop, push, length } from "jayess:array";
import { replaceAll, startsWith } from "jayess:string";
import { selectPattern } from "./package-pattern.js";

function collectTargets(value, targets, capture) {
  const type = kind(value);
  if (type === "string") {
    const target = asString(value);
    if (target !== null) { push(targets, capture === "" ? target : replaceAll(target, "*", capture)); }
  } else if (type === "array") {
    for (const item of items(value)) { collectTargets(item, targets, capture); }
  } else if (type === "object") {
    const previous = length(targets);
    for (const condition of ["jayess", "import", "default"]) {
      const item = get(value, condition);
      if (item !== null) { collectTargets(item, targets, capture); }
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
      collectTargets(explicit, targets, "");
      return targets;
    }
    const names = keys(value);
    if (key !== ".") {
      const pattern = selectPattern(names, key);
      if (pattern.name !== "") {
        const matched = get(value, pattern.name);
        if (matched !== null) { collectTargets(matched, targets, pattern.capture); }
      }
      return targets;
    }
    for (const name of names) {
      if (name === "." || startsWith(name, "./")) { return targets; }
    }
  }
  if (key === ".") { collectTargets(value, targets, ""); }
  return targets;
}
