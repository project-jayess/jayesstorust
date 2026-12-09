import { labels, ordered } from "rust:map-rows";
import { print } from "jayess:console";

function checkedScores() {
  const expected = [false, true];
  const scores = ordered([[[2, true], 23], [[1, false], 0], [[1, false], 19]]);
  var index = 0;
  var total = 0;
  for (const [key, score] of scores) {
    const [rank, active] = key;
    if (rank !== index + 1 || active !== expected[index]) { return 0; }
    index++;
    total = total + score;
  }
  return index === 2 ? total : 0;
}

function checkedLabels() {
  const expected = ["café", "静"];
  var index = 0;
  for (const [key, label] of labels([[2, "静"], [1, "café"]])) {
    if (key !== index + 1 || label !== expected[index]) { return false; }
    index++;
  }
  return index === 2;
}

function main() {
  if (!checkedLabels()) { return 1; }
  const total = checkedScores();
  print(total);
  return total;
}
