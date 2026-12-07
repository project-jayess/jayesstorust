import { reduce } from "jayess:array";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, step, value) {
  state.trace = state.trace * 10 + step;
  return value;
}

function add(left, right, last) {
  return left + right + last;
}

function fold(total, row) {
  return total + row.score;
}

function* values(state) {
  var first = 19;
  const change = () => { first = 99; return mark(state, 1, "argument"); };
  const score = add(first, (yield change()) ?? 21, mark(state, 2, 2));
  const total = reduce([{ score }], fold, (yield mark(state, 3, "initial")) ?? 0);
  const copied = reduce([{ score }], (sum, row) => sum + row.score, (yield "callback") ?? 0);
  mark(state, 4, (yield "statement") ?? copied);
  return total;
}

function main() {
  const state = { trace: 0 };
  const iterator = values(state);
  const argument = next(iterator);
  if (argument.value !== "argument" || state.trace !== 1) { return 1; }
  const initial = next(iterator);
  if (initial.value !== "initial" || state.trace !== 123) { return 2; }
  const callback = next(iterator);
  const statement = next(iterator);
  if (callback.value !== "callback" || statement.value !== "statement" || state.trace !== 123) { return 3; }
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || state.trace !== 1234 || result.value !== 42) { return 4; }
  print(42);
  return 42;
}
