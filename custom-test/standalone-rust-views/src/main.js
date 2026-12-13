import { fixed, labels, nested_fixed, rows, tail } from "rust:views";
import { print } from "jayess:console";

function main() {
  const [left, right] = fixed([19, 23]);
  const word = labels(["résultat"])[0];
  if (word !== "résultat") { return 1; }
  const pair = nested_fixed([[left, right]])[0];
  const fromPin = tail([0, pair[0]])[0];
  const fromNested = rows([null, [pair[1]]])[0];
  const total = fromPin + fromNested[0];
  print(total);
  return total;
}
