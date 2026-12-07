import { add, append, copy, update_then_fail } from "rust:bytes-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function edit(input) {
  bytes.set(input, 0, 40);
  return 2;
}

function main() {
  const input = bytes.fromArray([0]);
  const alias = input;
  add(input, edit(alias));
  if (bytes.get(alias, 0) !== 42) { return 1; }
  append(null);
  append(alias);
  if (bytes.length(input) !== 2 || bytes.get(input, 1) !== 42) { return 2; }
  try { copy(input, alias); return 3; } catch (message) {
    if (message !== "Conflicting Rust byte buffer borrows") { return 4; }
  }
  const output = bytes.fromArray([0, 0]);
  copy(input, output);
  if (!bytes.equals(input, output)) { return 5; }
  bytes.set(output, 0, 0);
  try { update_then_fail(output); return 6; } catch (message) {
    if (message !== "after mutation") { return 7; }
  }
  const result = bytes.get(output, 0);
  print(result);
  return result;
}
