import { append, busy, limit, reset_wide, text, total, update_limit, view, wide } from "rust:guard-probe";
import { fromArray, get, length } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const input = ["ready", 19];
  const copy = view(input);
  if (copy[0] !== "ready" || copy[1] !== 19 || text("guarded") !== "guarded") { return 1; }
  copy[0] = "local";
  if (input[0] !== "ready") { return 2; }

  const bytes = fromArray([19]);
  const expanded = append(bytes);
  if (length(bytes) !== 1 || get(expanded, 1) !== 23) { return 3; }

  const before = total(0);
  try { busy(); return 4; } catch (reason) {
    if (reason === "") { return 5; }
  }
  const after = total(23);
  if (before !== 19 || after !== 42) { return 6; }

  if (limit() !== 9 || update_limit(false) !== null) { return 7; }
  if (update_limit(true) !== 10 || limit() !== 10) { return 8; }
  try { wide(); return 9; } catch (reason) {
    if (reason !== "Rust i64 result is outside the Jayess safe integer range") { return 10; }
  }
  if (reset_wide() !== 42) { return 11; }
  print(after);
  return after;
}
