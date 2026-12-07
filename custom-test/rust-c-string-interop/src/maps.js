import { mixed_rows, stored_entries } from "rust:native-text";
import * as object from "jayess:object";
import { fromArray, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const input = object.mutable({ "é": "./終", empty: null });
  const copied = stored_entries(input);
  object.set(input, "é", "changed");
  if (object.get(copied, "é") !== "./終") { return 1; }
  if (!object.has(copied, "empty") || object.get(copied, "empty") !== null) { return 2; }
  if (object.has(stored_entries(null), "é")) { return 3; }

  var count = 0;
  for (const row of mixed_rows([{ "é": "first" }, null, { "é": "last" }])) {
    if (row === null) {
      if (count !== 1) { return 4; }
    } else {
      if (object.get(row, "é") !== (count === 0 ? "first" : "last")) { return 5; }
    }
    count++;
  }
  if (count !== 3) { return 6; }
  const malformed = object.mutable({ "é": "./終", empty: null });
  object.set(malformed, toUtf8(fromArray([0])), "./終");
  try {
    stored_entries(malformed);
    return 7;
  } catch (message) {
    if (message !== "Rust C string input contains a NUL byte") { return 8; }
  }
  print(42);
  return 42;
}
