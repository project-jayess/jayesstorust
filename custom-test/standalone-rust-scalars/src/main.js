import { adjust, append, check, label, precision, ready } from "rust:scalars";
import { print } from "jayess:console";

function retainedText() {
  const text = append(ready(), "✓");
  return label(text, true);
}

function main() {
  const valid = retainedText() === "ready✓" && label("hidden", false) === null;
  check(valid && precision(16777217) === 16777216);
  const add = adjust;
  const result = add(19, 23);
  if (adjust(result, null) !== 42) { return 1; }
  print(result);
  return result;
}
