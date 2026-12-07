import { echo, labels, matches, optional } from "rust:borrowed-probe";
import { print } from "jayess:console";

function main() {
  const input = ["é", "終"];
  const copied = echo(input);
  input[0] = "changed";
  if (!matches(copied) || !matches(labels()) || matches(input)) { return 1; }
  const values = optional([19, 23]);
  if (values === null || optional(null) !== null) { return 2; }
  const [first, second] = values;
  print(first + second);
  return first + second;
}
