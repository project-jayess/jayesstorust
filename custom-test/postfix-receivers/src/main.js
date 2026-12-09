import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function current(state) {
  state.reads = state.reads + 1;
  return state.source;
}

function* read(state) {
  return current(state).rows[(yield "index") ?? 1]?.value ?? 0;
}

function main() {
  const original = { rows: [{ value: 19 }, { value: 23 }] };
  const replacement = { rows: [{ value: 0 }, { value: 0 }] };
  const state = { reads: 0, source: original };
  const cursor = read(state);
  if (state.reads !== 0) { return 1; }
  const first = next(cursor);
  if (state.reads !== 1 || first.value !== "index") { return 2; }
  state.source = replacement;
  original.rows[1].value = 42;
  const last = next(cursor);
  if (!last.done || state.reads !== 1) { return 3; }
  const returned = completion(cursor, 0);
  const result = returned.value ?? 0;
  print(result);
  return result;
}
