import { add, echo, lower } from "rust:lookup";
import { print } from "jayess:console";

function main() {
  if (echo("résultat") !== "résultat") { return 1; }
  if (lower(null) !== null || lower("A") !== "a") { return 2; }
  const result = add(19, 23);
  print(result);
  return result;
}
