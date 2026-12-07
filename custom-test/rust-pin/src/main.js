import { buffers, updated } from "rust:pin-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const [label, score] = updated(["é", 19]);
  if (label !== "é" || score !== 42) { return 1; }
  const original = fromArray([42, 255]);
  const result = buffers(original);
  set(original, 0, 0);
  if (get(result, 0) !== 42 || get(result, 1) !== 255) { return 2; }
  print(score);
  return score;
}
