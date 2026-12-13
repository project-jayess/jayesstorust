import { assign, entries, fromEntries, get, has, remove, set } from "jayess:object";

export function update(labels) {
  if (labels === null || !has(labels, "z")) { return labels; }
  if (get(labels, "z") !== "before") { throw "Expected the last input entry"; }
  const alias = labels;
  const baseline = fromEntries(entries(labels));
  set(alias, "z", "after");
  remove(labels, "remove");
  assign(labels, { b: null });
  if (get(baseline, "z") !== "before" || !has(baseline, "remove")) { throw "Expected a field snapshot"; }
  return labels;
}
