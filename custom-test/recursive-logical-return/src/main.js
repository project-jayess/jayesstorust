import { print } from "jayess:console";

function label(value) {
  return value || label("ready");
}

function gate(open) {
  return open && gate(false);
}

function main() {
  if (label("") !== "ready" || label("direct") !== "direct" || gate(true) !== false) { return 1; }
  print(42);
  return 42;
}
