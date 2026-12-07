import { labels, min_priorities, priorities, rotate } from "rust:collection-probe";
import { print } from "jayess:console";

function main() {
  const expected = [19, 23, 23];
  var count = 0;
  for (const value of rotate([23, 19, 23])) {
    if (count >= 3 || value !== expected[count]) { return 1; }
    count++;
  }
  if (count !== 3) { return 2; }
  const words = ["é", null, "é"];
  count = 0;
  for (const value of labels(words)) {
    if (count >= 3 || value !== words[count]) { return 3; }
    count++;
  }
  if (count !== 3) { return 4; }
  const expectedPriorities = [23, 23, 19, null];
  count = 0;
  for (const value of priorities([19, null, 23, 23])) {
    if (count >= 4 || value !== expectedPriorities[count]) { return 5; }
    count++;
  }
  if (count !== 4) { return 6; }
  count = 0;
  for (const value of min_priorities([23, 19, 23])) {
    if (count >= 3 || value !== expected[count]) { return 7; }
    count++;
  }
  if (count !== 3) { return 8; }
  print(42);
  return 42;
}

