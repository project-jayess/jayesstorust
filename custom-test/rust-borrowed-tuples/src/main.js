import { items, optional, record } from "rust:tuple-probe";
import { parseInt } from "jayess:number";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const packet = bytes.fromArray([23]);
  const [label, [first, copied]] = record(["é", [parseInt("19"), packet]]);
  bytes.set(packet, 0, 0);
  if (label !== "é" || first === null || optional(null) !== null) { return 1; }
  const result = first + bytes.get(copied, 0);
  if (result !== 42) { return 2; }
  const answer = optional(["終", items()]);
  if (answer === null) { return 3; }
  const [text, sequence] = answer;
  var sum = 0;
  for (const item of sequence) { sum = sum + (item ?? 0); }
  if (text !== "終" || sum !== result) { return 4; }
  print(result);
  return result;
}
