import { borrowed_error, c_text, local_error, shared_error, trim } from "rust:errors-probe";
import { fromArray, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  if (shared_error(false) !== 42 || borrowed_error(false) !== 42) { return 1; }
  if (trim("base/child", "base") !== "child" || c_text("ready") !== "ready") { return 2; }
  try { shared_error(true); return 3; } catch (message) {
    if (message !== "shared error") { return 4; }
  }
  try { borrowed_error(true); return 5; } catch (message) {
    if (message !== "borrowed error") { return 6; }
  }
  try { trim("base/child", "other"); return 7; } catch (message) {
    if (message === "") { return 8; }
  }
  try { c_text(toUtf8(fromArray([65, 0, 66]))); return 9; } catch (message) {
    if (message === "") { return 10; }
  }
  try { local_error(); return 11; } catch (message) {
    if (message !== "local error") { return 12; }
  }
  print(42);
  return 42;
}
