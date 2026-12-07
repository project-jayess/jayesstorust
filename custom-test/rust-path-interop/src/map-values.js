import { copy_paths, static_values, text_rows } from "rust:native-paths";
import * as object from "jayess:object";
import { print } from "jayess:console";

function main() {
  const original = object.mutable({ path: "./終", missing: null });
  const result = copy_paths(original);
  object.set(original, "path", "changed");
  if (object.get(result, "path") !== "./終") { return 1; }
  if (!object.has(result, "missing") || object.get(result, "missing") !== null) { return 2; }
  if (object.has(copy_paths(null), "path")) { return 3; }

  var count = 0;
  for (const row of text_rows([{ word: "é" }, null, { word: "終" }])) {
    if (row === null) {
      if (count !== 1) { return 4; }
    } else {
      if (object.get(row, "word") !== (count === 0 ? "é" : "終")) { return 5; }
    }
    count++;
  }
  if (count !== 3 || object.get(static_values(), "label") !== "é") { return 6; }
  print(42);
  return 42;
}
