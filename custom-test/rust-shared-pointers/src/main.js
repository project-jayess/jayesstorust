import { borrowed_bytes, borrowed_pair, boxed_labels, buffers, duplicate, readings, echo, echo_bytes } from "rust:pointer-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const input = ["café", 42];
  const [first, second] = duplicate(input);
  first[0] = "updated";
  if (second[0] !== "café" || second[1] !== 42 || input[0] !== "café") { return 1; }
  const numbers = readings([19, 23]);
  if (numbers === null || readings(null) !== null) { return 2; }
  var total = 0;
  for (const value of numbers) { total = total + value; }
  if (total !== 42 || echo("京都") !== "京都") { return 3; }
  const original = fromArray([19, 23]);
  const copied = echo_bytes(original);
  set(original, 0, 0);
  if (get(copied, 0) !== 19 || get(copied, 1) !== 23) { return 4; }
  for (const buffer of buffers([copied, copied])) {
    if (buffer === copied || get(buffer, 1) !== 23) { return 5; }
  }
  const expected = ["é", null];
  var index = 0;
  for (const label of boxed_labels(expected)) {
    if (index >= 2 || label !== expected[index]) { return 6; }
    index++;
  }
  if (index !== 2) { return 7; }
  const [name, score] = borrowed_pair(input);
  if (name !== "café" || score !== 42 || borrowed_bytes(null) !== null) { return 8; }
  const returned = borrowed_bytes(copied);
  if (returned === null || returned === copied || get(returned, 1) !== 23) { return 9; }
  print(total);
  return 42;
}
