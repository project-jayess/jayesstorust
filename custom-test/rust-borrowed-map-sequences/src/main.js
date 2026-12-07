import { increment, total, labels } from "rust:borrowed-rows";
import * as object from "jayess:object";
import { print } from "jayess:console";

function main() {
  const first = object.mutable({ "é": 18 });
  const output = increment([first, null, { "é": 22 }]);
  object.set(first, "é", 0);
  var score = 0;
  var absent = 0;
  for (const row of output) {
    if (row === null) { absent++; }
    else { score = score + (object.get(row, "é") ?? 0); }
  }
  if (absent !== 1 || total([{ "終": 19 }, { "終": 23 }]) !== 42 || total(null) !== 0) { return 1; }
  const staticRows = labels();
  for (const row of staticRows) {
    if (object.get(row, "é") !== 42) { return 2; }
  }
  print(score);
  return score;
}
