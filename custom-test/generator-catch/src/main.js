import { print } from "jayess:console";

function* values(state, fail) {
  try {
    yield "first";
    if (fail) { throw "caught"; }
  } catch (message) {
    state.caught = true;
    yield message;
    yield "recovered";
  }
  yield "last";
}

function main() {
  const state = { caught: false };
  const iterator = values(state, true);
  for (const item of iterator) {
    if (item !== "first" || state.caught) { return 1; }
    break;
  }
  const expected = ["caught", "recovered", "last"];
  var index = 0;
  for (const item of iterator) {
    if (item !== expected[index]) { return 2; }
    index = index + 1;
  }
  if (!state.caught || index !== 3) { return 3; }
  const normal = { caught: false };
  for (const item of values(normal, false)) {
    if (item !== "first" && item !== "last") { return 4; }
  }
  if (normal.caught) { return 5; }
  print(42);
  return 42;
}
