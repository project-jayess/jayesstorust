import { choose, trim, label, inspect, accepts } from "rust:scalar-probe";
import { print } from "jayess:console";

function buildText() {
  return choose(true, "  ready  ");
}

function main() {
  const result = trim(buildText());
  if (result !== "ready" || label() !== "rust") { return 1; }
  if (!accepts(result, true) || accepts(result, false)) { return 2; }
  if (inspect(result) !== null) { return 3; }
  print(42);
  return 42;
}
