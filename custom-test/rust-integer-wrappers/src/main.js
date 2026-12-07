import { arithmetic, rows, wide } from "rust:wrapper-probe";
import { print } from "jayess:console";

function main() {
  const result = arithmetic(255, 255);
  if (result[0] !== 0 || result[1] !== 255) { return 1; }
  var count = 0;
  var score = 0;
  for (const value of rows([null, -1, 43])) {
    if (count === 0 && value !== null) { return 2; }
    score = score + (value ?? 0);
    count++;
  }
  if (count !== 3 || score !== 42) { return 3; }
  try { arithmetic(256, 0); return 4; }
  catch (error) {
    if (error !== "Rust u8 argument requires a whole number in range") { return 5; }
  }
  try { wide(); return 6; }
  catch (error) {
    if (error !== "Rust u128 result is outside the Jayess safe integer range") { return 7; }
  }
  print(score);
  return score;
}
