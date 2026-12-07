import { borrow_os, invalid_os, map_os, owned_os, shared_os } from "rust:native-paths";
import { print } from "jayess:console";
import { get } from "jayess:object";

function main() {
  if (shared_os("é") !== "é" || shared_os(null) !== null) { return 1; }
  var count = 0;
  for (const value of borrow_os(["é", null, "終"])) {
    if (value !== (count === 0 ? "終" : count === 1 ? null : "é")) { return 2; }
    count++;
  }
  if (count !== 3) { return 3; }
  for (const value of owned_os(["é", "終"])) {
    if (value !== (count === 3 ? "終" : "é")) { return 4; }
    count++;
  }
  if (count !== 5) { return 5; }
  if (get(map_os({ "é": "終" }), "é") !== "終") { return 6; }
  try {
    if (invalid_os() !== null) { return 7; }
  } catch (message) {
    if (message !== "Rust OS string result is not UTF-8") { return 8; }
  }
  print(42);
  return 42;
}
