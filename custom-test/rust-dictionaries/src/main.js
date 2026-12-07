import { borrowed, cow_keys, optional, recount, rows, shared_keys } from "rust:dictionary-probe";
import * as object from "jayess:object";
import { get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const data = object.mutable({ score: 19 });
  const counted = recount(data);
  if (object.get(counted, "score") !== 42 || object.get(data, "score") !== 19) { return 1; }
  if (object.has(optional(null), "score") || object.has(optional({}), "score") ||
      object.get(optional({ score: 19 }), "score") !== 19) { return 2; }

  const first = object.get(borrowed(), "é");
  if (first === null) { return 3; }
  set(first, 0, 99);
  const second = object.get(borrowed(), "é");
  if (second === null || get(second, 0) !== 19) { return 4; }

  for (const row of rows([{ score: 42, pending: null }])) {
    if (object.get(row, "score") !== 42 || !object.has(row, "pending") ||
        object.get(row, "pending") !== null) { return 5; }
  }
  try { recount(object.mutable({ score: 32768 })); return 6; }
  catch (message) {
    if (message !== "Rust i16 argument requires a whole number in range") { return 7; }
  }
  if (object.get(shared_keys({ "é": 19 }), "é") !== 42) { return 8; }
  const result = cow_keys({ "京都": 19 });
  if (object.get(result, "京都") !== 19 || object.get(result, "bonus") !== 23) { return 9; }
  print(42);
  return 42;
}
