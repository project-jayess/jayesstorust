import { empty, score, shared, stored_null } from "rust:once-probe";
import { print } from "jayess:console";

function main() {
  const total = score(19);
  if (total !== 42 || shared() !== "ready" || stored_null() !== null) { return 1; }
  try { empty(); return 2; }
  catch (message) {
    if (message !== "Uninitialized returned Rust OnceLock") { return 3; }
  }
  print(total);
  return total;
}
