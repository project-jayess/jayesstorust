import { print } from "jayess:console";

function bump(state, increment) {
  state.count = state.count + 1;
  return increment;
}

function* scores(state, first) {
  yield bump(state, first);
  yield null;
  yield bump(state, 23);
}

function* empty() {}

function fail(ready) {
  if (ready) { throw "failed yield"; }
  return 0;
}

function* failing() {
  yield fail(true);
  yield 99;
}

function main() {
  const state = { count: 0 };
  const iterator = scores(state, 19);
  if (state.count !== 0) { return 1; }
  var total = 0;
  for (const score of iterator) {
    total = total + (score ?? 0);
    break;
  }
  if (total !== 19 || state.count !== 1) { return 2; }
  var missing = 0;
  const alias = iterator;
  for (const score of alias) {
    if (score === null) { missing = missing + 1; }
    else { total = total + score; }
  }
  if (missing !== 1 || state.count !== 2) { return 3; }
  for (const score of iterator) { return 4; }
  for (const item of empty()) { return 5; }
  const failed = failing();
  try {
    for (const item of failed) { return 6; }
    return 7;
  } catch (message) { if (message !== "failed yield") { return 8; } }
  for (const item of failed) { return 9; }
  print(total);
  return total;
}
