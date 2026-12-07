import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function optional(present, value) {
  return present ? value : null;
}

function index(state) {
  state.evaluations = state.evaluations + 1;
  return "index";
}

function* lookup(record, state) {
  return record?.[(yield index(state)) ?? "score"] ?? 42;
}

function main() {
  const state = { evaluations: 0 };
  const record = { score: 19 };
  const missing = lookup(optional(false, record), state);
  const skipped = next(missing);
  const defaultValue = completion(missing, 0);
  if (!skipped.done || defaultValue.value !== 42 || state.evaluations !== 0) { return 1; }
  const present = lookup(optional(true, record), state);
  const first = next(present);
  if (first.done || first.value !== "index" || state.evaluations !== 1) { return 2; }
  record.score = 42;
  const end = next(present);
  const actual = completion(present, 0);
  if (!end.done || actual.value !== 42 || state.evaluations !== 1) { return 3; }
  print(42);
  return 42;
}
