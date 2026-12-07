import { print } from "jayess:console";

function finish(state) {
  state.returned = true;
  return "done";
}

function* values(state) {
  const first = 19;
  while (true) {
    try {
      yield first;
      return finish(state);
    } catch (message) {
      yield 99;
    } finally {
      yield 23;
    }
  }
  yield 100;
}

function* override() {
  try { throw "replaced"; }
  finally { if (true) { return; } }
  yield 101;
}

function main() {
  const state = { returned: false };
  const iterator = values(state);
  var sum = 0;
  for (const item of iterator) { sum = sum + item; break; }
  if (sum !== 19 || state.returned) { return 1; }
  for (const item of iterator) { sum = sum + item; }
  if (sum !== 42 || !state.returned) { return 2; }
  for (const item of override()) { return 3; }
  print(sum);
  return sum;
}
