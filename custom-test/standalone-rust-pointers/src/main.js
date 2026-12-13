import { allow_empty, borrowed, label, round_trip, rows } from "rust:pointers";
import { print } from "jayess:console";

function main() {
  const [left, right] = round_trip([19, 23]);
  if (label("résultat") !== "résultat" || allow_empty(null) !== null) { return 1; }
  if (allow_empty(left) !== 19 || borrowed("copied") !== "copied") { return 2; }
  var sum = 0;
  for (const value of rows([left, right])) { sum = sum + value; }
  print(sum);
  return sum;
}
