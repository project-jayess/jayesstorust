import { print } from "jayess:console";

function* scores(state, input) {
  const [first] = input;
  var total = first;
  state.phase = 1;
  yield total;
  const [, second] = input;
  total = total + second;
  state.phase = 2;
  yield total;
  const finalPhase = state.phase + 1;
  state.phase = finalPhase;
}

function main() {
  const state = { phase: 0 };
  const input = [18, 20];
  const iterator = scores(state, input);
  if (state.phase !== 0) { return 1; }
  input[0] = 19;
  for (const score of iterator) {
    if (score !== 19 || state.phase !== 1) { return 2; }
    break;
  }
  input[1] = 23;
  var result = 0;
  for (const score of iterator) {
    if (state.phase !== 2) { return 3; }
    result = score;
  }
  if (state.phase !== 3 || result !== 42) { return 4; }
  print(result);
  return result;
}
