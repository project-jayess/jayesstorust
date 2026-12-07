import { busy, poisoned, score, shared } from "rust:lock-probe";
import { print } from "jayess:console";

function main() {
  const total = score(19);
  if (total !== 42 || shared() !== "ready") { return 1; }
  try { busy(); return 2; }
  catch (message) {
    if (message !== "Cannot read returned Rust RwLock: locked or poisoned") { return 3; }
  }
  try { poisoned(); return 4; }
  catch (message) {
    if (message !== "Poisoned returned Rust Mutex") { return 5; }
  }
  print(total);
  return total;
}
