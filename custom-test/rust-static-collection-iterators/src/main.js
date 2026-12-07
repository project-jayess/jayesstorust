import { entries, keys, labels, values } from "rust:static-iterators";
import { print } from "jayess:console";
import { next } from "jayess:iterator";

function main() {
  const cursor = entries();
  const alias = cursor;
  const first = next(cursor);
  const row = first.value;
  if (first.done || row === null || row[0] !== "a" || row[1] !== 19) { return 1; }
  var total = row[1] ?? 0;
  var count = 0;
  for (const [key, value] of alias) {
    if (count === 0 && (key !== "b" || value !== null)) { return 2; }
    if (count === 1 && (key !== "c" || value !== 23)) { return 3; }
    total = total + (value ?? 0);
    count++;
  }
  if (count !== 2 || total !== 42) { return 4; }

  var keyOrder = "";
  for (const key of keys()) { keyOrder = `${keyOrder}${key}`; }
  var labelOrder = "";
  for (const label of labels()) { labelOrder = `${labelOrder}${label}`; }
  if (keyOrder !== "abcz" || labelOrder !== "終é") { return 5; }

  const delayed = values();
  var beforeError = 0;
  try {
    for (const value of delayed) { beforeError = beforeError + (value ?? 0); }
    return 6;
  } catch (message) {
    if (message !== "Rust i64 result is outside the Jayess safe integer range" || beforeError !== 42) { return 7; }
  }
  print(total);
  return total;
}
