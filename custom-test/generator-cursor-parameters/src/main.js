import { next } from "jayess:iterator";
import { print } from "jayess:console";
import { make, read, replace, recurse } from "./cursors.js";

function yields(cursor, expected) {
  return next(cursor).value === 19 && next(cursor).value === expected && next(cursor).done;
}

function main() {
  if (!yields(read(make({ total: 42 })), 42)) { return 1; }
  if (!yields(read(make({ total: "record text" })), "record text")) { return 2; }
  if (!yields(replace(make({ total: 42 }), make(23)), 23)) { return 3; }
  if (!yields(recurse(make({ total: 42 }), make(23)), 23)) { return 4; }
  print(42);
  return 42;
}
