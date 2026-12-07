import { echo, transpose } from "rust:matrix-probe";
import { print } from "jayess:console";

function main() {
  const [[a, b], [c, d]] = transpose([[2, 7], [11, 22]]);
  if (a !== 2 || b !== 11 || c !== 7 || d !== 22) { return 1; }
  const input = [["é"], ["終"]];
  const returned = echo(input);
  if (returned === null || echo(null) !== null) { return 2; }
  const row = input[0];
  row[0] = "changed";
  const [[first], [second]] = returned;
  if (first !== "é" || second !== "終") { return 3; }
  print(a + b + c + d);
  return a + b + c + d;
}
