import { labels, rows, sorted, unique_cow_lists, unique_lists } from "rust:set-probe";
import { print } from "jayess:console";

function main() {
  var score = 0;
  var count = 0;
  for (const value of sorted([23, 19, 23])) {
    if (count === 0 && value !== 19 || count === 1 && value !== 23) { return 1; }
    score = score + value;
    count++;
  }
  if (score !== 42 || count !== 2) { return 2; }
  const expected = [null, "a", "é"];
  count = 0;
  for (const label of labels()) {
    if (count >= 3 || label !== expected[count]) { return 3; }
    count++;
  }
  if (count !== 3) { return 4; }
  count = 0;
  for (const row of rows([[["B", false], ["A", true], ["B", false]]])) {
    for (const item of row) {
      if (count === 0 && item[0] !== "A" || count === 1 && item[0] !== "B") { return 5; }
      count++;
    }
  }
  if (count !== 2) { return 6; }
  try { sorted([32768]); return 7; }
  catch (message) {
    if (message !== "Rust i16 argument requires a whole number in range") { return 8; }
  }
  const expectedItems = [19, 23, 23];
  count = 0;
  for (const row of unique_lists([[23], [19, 23], [23]])) {
    for (const item of row) {
      if (count >= 3 || item !== expectedItems[count]) { return 9; }
      count++;
    }
  }
  if (count !== 3) { return 10; }
  count = 0;
  for (const row of unique_cow_lists([[23], [19, 23], [23]])) {
    for (const item of row) {
      if (count >= 3 || item !== expectedItems[count]) { return 11; }
      count++;
    }
  }
  if (count !== 3) { return 12; }
  print(score);
  return score;
}
