import { adjust, borrowed_flags, pairs } from "rust:cow-probe";
import { print } from "jayess:console";

function main() {
  const input = [19, 22];
  var score = 0;
  for (const number of adjust(input)) { score = score + number; }
  if (score !== 42 || input[1] !== 22) { return 1; }
  var count = 0;
  for (const pair of pairs([["é", true]])) {
    if (pair[0] !== "é" || !pair[1]) { return 2; }
    count++;
  }
  for (const pair of pairs(null)) { return 3; }
  for (const flag of borrowed_flags()) { if (flag) { count++; } }
  if (count !== 2) { return 4; }
  try { adjust([32768, 0]); return 5; } catch (message) {}
  print(score);
  return score;
}
