import { unique_buffers, unique_labels } from "rust:set-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const first = fromArray([23]);
  const buffers = unique_buffers([first, fromArray([19]), fromArray([23])]);
  set(first, 0, 0);
  const expected = [19, 23];
  var count = 0;
  var total = 0;
  for (const buffer of buffers) {
    const value = get(buffer, 0);
    if (buffer === first || count >= 2 || value !== expected[count]) { return 1; }
    total = total + value;
    count++;
  }
  if (count !== 2 || total !== 42) { return 2; }
  count = 0;
  const labels = ["a", "é"];
  for (const label of unique_labels(["é", "a", "é"])) {
    if (count >= 2 || label !== labels[count]) { return 3; }
    count++;
  }
  if (count !== 2) { return 4; }
  print(total);
  return total;
}
