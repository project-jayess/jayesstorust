import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";
import { alternatives, child, parent, selected, test } from "./expressions.js";

function main() {
  const state = { trace: 0 };
  const source = child();
  const cursor = parent(state, source);
  if (next(cursor).value !== 8 || state.trace !== 1) { return 1; }
  if (next(cursor).value !== 13 || state.trace !== 12) { return 2; }
  if (next(cursor).value !== 21 || completion(source, 0).done) { return 3; }
  if (next(cursor).value !== 42 || state.trace !== 123) { return 4; }
  if (completion(source, 0).value !== 38) { return 5; }
  if (next(cursor).value !== 5 || next(cursor).value !== 7) { return 6; }
  if (!next(cursor).done || completion(cursor, 0).value !== 42) { return 7; }

  const unused = child();
  const skipped = selected(unused, false);
  if (!next(skipped).done || completion(skipped, 0).value !== 42) { return 8; }
  if (next(unused).value !== 13) { return 9; }
  const taken = selected(child(), true);
  if (next(taken).value !== 13 || next(taken).value !== 21 || !next(taken).done) { return 10; }
  if (completion(taken, 0).value !== 38) { return 11; }

  const condition = test();
  if (next(condition).value !== 34 || next(condition).value !== 42 || !next(condition).done) { return 12; }
  const mixed = alternatives(false);
  if (next(mixed).value !== 6 || !next(mixed).done || completion(mixed, 0).value !== 42) { return 13; }
  print(42);
  return 42;
}
