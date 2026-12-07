import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* indexed(initial, replacement, state) {
  var receiver = initial;
  const switchReceiver = () => { receiver = replacement; return mark(state, 1, "key"); };
  receiver[(yield switchReceiver()) ?? mark(state, 2, state.key)] = (yield mark(state, 3, "value")) ?? 42;
  return initial.left;
}

function* named(initial, replacement) {
  var receiver = initial;
  const change = () => { receiver = replacement; return "field"; };
  receiver.left = (yield change()) ?? 42;
  return initial.left;
}

function main() {
  const initial = { left: 0, right: 7 };
  const replacement = { left: 99, right: 99 };
  const state = { trace: 0, key: "right" };
  const iterator = indexed(initial, replacement, state);
  const first = next(iterator);
  if (first.done || first.value !== "key" || state.trace !== 1) { return 1; }
  state.key = "left";
  const second = next(iterator);
  if (second.done || second.value !== "value" || state.trace !== 123 || initial.left !== 0) { return 2; }
  state.key = "right";
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || result.value !== 42 || initial.right !== 7 || replacement.left !== 99) { return 3; }
  initial.left = 0;
  const property = named(initial, replacement);
  const field = next(property);
  const fieldEnd = next(property);
  const fieldResult = completion(property, 0);
  if (field.value !== "field" || !fieldEnd.done || fieldResult.value !== 42 || replacement.left !== 99) { return 4; }
  print(42);
  return 42;
}
