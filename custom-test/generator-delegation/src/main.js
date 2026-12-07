import { print } from "jayess:console";

function* child(state) {
  yield advance(state, 18);
  yield advance(state, 19);
}

function advance(state, value) {
  state.pulls = state.pulls + 1;
  return value;
}

function* parent(source) {
  yield 5;
  yield* source;
  yield null;
}

function main() {
  const state = { pulls: 0 };
  const inner = child(state);
  const outer = parent(inner);
  var total = 0;
  for (const value of outer) {
    total = total + (value ?? 0);
    if (total === 23) { break; }
  }
  if (total !== 23 || state.pulls !== 1) { return 1; }
  var missing = 0;
  for (const value of outer) {
    if (value === null) { missing = missing + 1; }
    else { total = total + value; }
  }
  if (total !== 42 || missing !== 1 || state.pulls !== 2) { return 2; }
  for (const value of inner) { return 3; }
  print(total);
  return total;
}
