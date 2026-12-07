import { empty, ordered_labels, pair, rows, score_pair, totals } from "rust:fixed-probe";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";

function rowFor(present, buffer) {
  if (present) { return [19, buffer]; }
  return null;
}

function main() {
  const [first, second] = ordered_labels(["é", "終"]);
  if (first !== "終" || second !== "é") { return 1; }
  const [sum, last] = totals([pair([19, 23], true), [true]]);
  if (sum !== 42 || last !== 23) { return 2; }
  empty([]);
  const buffer = fromArray([0, 255]);
  const [row, absent] = rows([rowFor(false, buffer), rowFor(true, buffer)]);
  if (row === null || absent !== null || row[0] !== 42 || get(row[1], 1) !== 255) { return 3; }
  if (score_pair([19, 23]) !== 42) { return 4; }
  print(sum);
  return sum;
}
