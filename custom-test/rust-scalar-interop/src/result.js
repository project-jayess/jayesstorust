import { checked_text, validate } from "rust:scalar-probe";
import { print } from "jayess:console";

function input() {
  return "ready";
}

function main() {
  if (checked_text(input(), true) !== "ready") { return 1; }
  if (checked_text(input(), false) !== null || validate(true) !== null) { return 2; }
  try {
    checked_text("", true);
    return 3;
  } catch (message) {
    if (message !== "empty input") { return 4; }
  }
  try {
    validate(false);
    return 5;
  } catch (message) {
    if (message !== "disabled") { return 6; }
  }
  print(42);
  return 42;
}
