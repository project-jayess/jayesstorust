import { borrowed_paths, owned_paths, path_rows, static_keys } from "rust:native-paths";
import * as object from "jayess:object";
import { print } from "jayess:console";

function main() {
  const original = object.mutable({ "./é": 40 });
  const borrowed = borrowed_paths(original);
  object.set(original, "./é", 0);
  if (object.get(borrowed, "./é") !== 42) { return 1; }
  if (object.has(borrowed_paths(null), "./é")) { return 2; }

  const owned = owned_paths({ "./終": 42 });
  if (object.get(owned, "./終") !== 42) { return 3; }
  if (object.get(static_keys(), "é") !== 42) { return 4; }

  var score = 0;
  var absent = 0;
  for (const row of path_rows([{ "終": 19 }, null, { "終": 23 }])) {
    if (row === null) { absent++; }
    else { score = score + (object.get(row, "終") ?? 0); }
  }
  if (absent !== 1 || score !== 42) { return 5; }
  print(score);
  return score;
}
