import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* root(state) {
  yield 19;
  state.visits = state.visits + 1;
  return 42;
  state.visits = state.visits + 1;
  yield "dead";
}

function* loop() {
  while (true) {
    yield 23;
    break;
    const dead = "dead";
    yield dead;
  }
}

function main() {
  const state = { visits: 0 };
  const iterator = root(state);
  const first = next(iterator);
  const value = first.value;
  if (first.done || value === null || state.visits !== 0) { return 1; }
  const stopped = next(iterator);
  const result = completion(iterator);
  if (!stopped.done || result.value !== 42 || state.visits !== 1) { return 2; }
  var total = value;
  for (const item of loop()) { total = total + item; }
  if (total !== 42) { return 3; }
  print(total);
  return 42;
}
