import { optional_trim, optional_owned, optional_number } from "rust:scalar-probe";
import { print } from "jayess:console";

function input(flag) {
  return flag ? "  ready  " : null;
}

function main() {
  const borrowed = optional_trim(input(true));
  if (borrowed !== "ready" || optional_trim(null) !== null) { return 1; }
  if (optional_owned("owned") !== "owned" || optional_owned(input(false)) !== null) { return 2; }
  if (optional_number(42, true) !== 42 || optional_number(42, null) !== null) { return 3; }
  print(42);
  return 42;
}
