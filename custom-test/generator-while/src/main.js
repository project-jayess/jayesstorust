import { print } from "jayess:console";

function running(state) {
  state.checks = state.checks + 1;
  return state.enabled;
}

function* values(state) {
  var iteration = 0;
  while (running(state)) {
    const first = iteration === 0 ? 10 : 11;
    yield first;
    iteration = iteration + 1;
    yield 10;
  }
  yield 1;
}

function main() {
  const state = { checks: 0, enabled: true };
  const iterator = values(state);
  if (state.checks !== 0) { return 1; }
  var sum = 0;
  var count = 0;
  for (const item of iterator) {
    sum = sum + item;
    count = count + 1;
    if (count === 3) { state.enabled = false; }
  }
  if (state.checks !== 3 || count !== 5 || sum !== 42) { return 2; }
  print(sum);
  return sum;
}
