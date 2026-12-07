import { inspect, optional, rows, static_pair } from "rust:reverse-probe";
import { print } from "jayess:console";

function main() {
  if (optional("é") !== "é" || optional(null) !== null) { return 1; }
  const first = static_pair();
  const second = static_pair();
  if (!first[1] || first === second || inspect(["test", 19]) + second[0] !== 42) { return 2; }
  var count = 0;
  var score = 0;
  for (const row of rows([["A", 19], ["B", 23]])) {
    if (count === 0 && row[0] !== "B" || count === 1 && row[0] !== "A") { return 3; }
    score = score + row[1];
    count++;
  }
  if (count !== 2 || score !== 42) { return 4; }
  print(score);
  return score;
}
