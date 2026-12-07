import { read_tuple } from "rust:scalar-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function enabled(flag) {
  return flag ? true : null;
}

function update(buffer) {
  bytes.set(buffer, 0, 42);
  return 0;
}

function main() {
  const buffer = bytes.fromArray([255, 0]);
  const input = ["ready", [buffer, enabled(true)]];
  const [label, score] = read_tuple(input, update(buffer));
  if (label !== "ready" || score !== 42) { return 1; }
  const [disabled, zero] = read_tuple(["ignored", [buffer, enabled(false)]], 0);
  if (disabled !== "" || zero !== 0) { return 2; }
  print(score);
  return score;
}
