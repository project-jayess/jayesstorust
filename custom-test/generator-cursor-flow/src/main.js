import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { next } from "jayess:iterator";
import { rebind } from "./bindings.js";
import { throughAliases, throughAsyncAlias } from "./slots.js";

function* child(result) {
  yield 19;
  return result;
}

function matches(cursor, expected) {
  for (const value of expected) {
    const pulled = next(cursor);
    if (pulled.done || pulled.value !== value) { return false; }
  }
  return next(cursor).done;
}

function main() {
  const result = { total: 42, tagged: true };
  if (!matches(rebind(child({ total: 23 }), child(result), true), [1, 2, 19, 42])) { return 1; }
  if (!matches(rebind(child({ total: 23 }), child(result), false), [1, 19, 23])) { return 2; }
  if (!matches(throughAliases(child(0), child(result), result), [19, 42])) { return 3; }
  const asyncCursor = throughAsyncAlias(child(0), child(result));
  if (waitSync(next(asyncCursor)).value !== 19 || waitSync(next(asyncCursor)).value !== 42) { return 4; }
  if (!waitSync(next(asyncCursor)).done) { return 5; }
  print(42);
  return 42;
}
