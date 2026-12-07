import { print } from "jayess:console";

function* pending(replace) {
  try {
    yield 19;
    throw "original";
  } finally {
    yield 23;
    if (replace) { throw "replacement"; }
  }
}

function* recovered() {
  try { throw "handled"; }
  catch (message) { yield message; }
  finally { yield "cleanup"; }
  yield "finished";
}

function verify(replace, expected) {
  var sum = 0;
  const iterator = pending(replace);
  for (const item of iterator) { sum = sum + (item ?? 0); break; }
  if (sum !== 19) { return 1; }
  try {
    for (const item of iterator) { sum = sum + (item ?? 0); }
    return 2;
  } catch (message) {
    if (message !== expected) { return 3; }
  }
  for (const item of iterator) { return 4; }
  return sum;
}

function main() {
  if (verify(false, "original") !== 42 || verify(true, "replacement") !== 42) { return 1; }
  const expected = ["handled", "cleanup", "finished"];
  var index = 0;
  for (const item of recovered()) {
    if (item !== expected[index]) { return 2; }
    index = index + 1;
  }
  if (index !== 3) { return 3; }
  print(42);
  return 42;
}
