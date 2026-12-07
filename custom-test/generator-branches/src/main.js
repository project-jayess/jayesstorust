import { print } from "jayess:console";
import { isFinite } from "jayess:number";

function* choices(state) {
  yield 19;
  if (state.enabled) {
    const value = 23;
    if (state.enabled) { yield value; }
  } else if (state.text) {
    yield "skipped";
  }
}

function main() {
  const state = { enabled: false, text: true };
  const iterator = choices(state);
  var first = 0;
  for (const value of iterator) {
    if (!isFinite(value) || value !== 19) { return 1; }
    first = value;
    break;
  }
  state.enabled = true;
  var result = 0;
  for (const value of iterator) {
    if (!isFinite(value) || value !== 23) { return 2; }
    result = first + value;
  }
  var textCount = 0;
  for (const value of choices({ enabled: false, text: true })) {
    if (value === "skipped") { textCount = textCount + 1; }
  }
  if (result !== 42 || textCount !== 1) { return 3; }
  print(result);
  return result;
}

