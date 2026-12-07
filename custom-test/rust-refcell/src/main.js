import { locked, shared, update } from "rust:cell-probe";
import { fromArray, get, length, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const original = fromArray([19]);
  const result = update([original, 19]);
  if (result[1] !== 42 || length(original) !== 1 || get(result[0], 1) !== 23) { return 1; }
  const first = shared();
  set(first, 0, 99);
  const second = shared();
  if (get(second, 0) !== 19) { return 2; }
  try { locked(); return 3; }
  catch (message) {
    if (message !== "Conflicting borrow of returned Rust RefCell") { return 4; }
  }
  print(42);
  return 42;
}
