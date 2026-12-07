import { print } from "jayess:console";

function* inner(state) {
  yield 19;
  {
    state.failed = true;
    throw "generator stopped";
  }
  yield 99;
}

function* outer(state) {
  yield* inner(state);
  yield 100;
}

function main() {
  const state = { failed: false };
  const iterator = outer(state);
  var sum = 0;
  for (const item of iterator) { sum = sum + (item ?? 0); break; }
  if (sum !== 19 || state.failed) { return 1; }
  try {
    for (const item of iterator) { return 2; }
    return 3;
  } catch (message) {
    if (message !== "generator stopped" || !state.failed) { return 4; }
    sum = sum + 23;
  }
  for (const item of iterator) { return 5; }
  print(sum);
  return sum;
}
