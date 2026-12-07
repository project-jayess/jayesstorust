import { print } from "jayess:console";

function update(state, index) {
  state.updates = state.updates + 1;
  return index + 1;
}

function* values(state) {
  do {
    yield 20;
    yield 1;
  } while (false);
  for (var i = 0; i < 2; i = update(state, i)) {
    yield 10 + i;
  }
}

function main() {
  const state = { updates: 0 };
  const iterator = values(state);
  var sum = 0;
  var count = 0;
  for (const item of iterator) {
    sum = sum + item;
    count = count + 1;
    if (count === 3) { break; }
  }
  if (sum !== 31 || state.updates !== 0) { return 1; }
  for (const item of iterator) { sum = sum + item; }
  if (sum !== 42 || state.updates !== 2) { return 2; }
  print(sum);
  return sum;
}
