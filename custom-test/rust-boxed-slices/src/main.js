import { label, reverse, flags, texts } from "rust:slice-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  if (label("é") !== "é" || label(null) !== "終") { return 1; }
  const input = bytes.fromArray([42, 255, 0]);
  const output = reverse(input);
  if (bytes.get(input, 0) !== 42 || !bytes.equals(output, bytes.fromArray([0, 255, 42]))) { return 2; }
  var present = 0;
  for (const flag of flags([true, null, false])) { if (flag !== null) { present = present + 1; } }
  if (present !== 2) { return 3; }
  const labels = texts(["é", null, "終"]);
  if (labels === null || texts(null) !== null) { return 4; }
  var index = 0;
  for (const text of labels) {
    if (text !== (index === 0 ? "é" : index === 1 ? null : "終")) { return 5; }
    index = index + 1;
  }
  if (index !== 3) { return 6; }
  const result = bytes.get(output, 2);
  print(result);
  return result;
}
