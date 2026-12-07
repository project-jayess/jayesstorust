import { includes, indexOf, mutable, push, snapshot } from "jayess:array";
import { print } from "jayess:console";

function append(items) {
  push(items, 42);
  return 42;
}

function main() {
  const shared = { score: 19 };
  const fixed = ["19", null, shared, 19, shared];
  if (indexOf(fixed, 19) !== 3 || indexOf(fixed, null) !== 1) { return 1; }
  if (indexOf(fixed, shared) !== 2 || includes(fixed, { score: 19 })) { return 2; }
  if (indexOf([], null) !== -1 || includes(fixed, false)) { return 3; }

  const dynamic = mutable([19]);
  const saved = snapshot(dynamic);
  if (indexOf(dynamic, append(dynamic)) !== 1) { return 4; }
  if (includes(saved, 42) || !includes(dynamic, 42)) { return 5; }

  const selected = includes(saved, 19) ? fixed : dynamic;
  if (indexOf(selected, "19") !== 0) { return 6; }
  print(42);
  return 42;
}
