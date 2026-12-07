import { ancestors, components, invalid_parts, parts } from "rust:native-paths";
import { next } from "jayess:iterator";
import { print } from "jayess:console";

function main() {
  const items = parts();
  const alias = items;
  const first = next(items);
  const second = next(alias);
  const end = next(items);
  if (first.value !== "é" || second.value !== "終" || !end.done) { return 1; }

  var count = 0;
  for (const value of components()) {
    if (value !== (count === 0 ? "終" : "é")) { return 2; }
    count++;
  }
  if (count !== 2) { return 3; }

  count = 0;
  for (const value of ancestors()) {
    if (value !== (count === 0 ? "é/終" : count === 1 ? "é" : "")) { return 4; }
    count++;
  }
  if (count !== 3) { return 5; }

  const invalid = invalid_parts();
  if (invalid !== null) {
    try {
      next(invalid);
      return 6;
    } catch (message) {
      if (message !== "Rust OS string result is not UTF-8") { return 7; }
    }
  }
  print(42);
  return 42;
}
