import { isArray } from "jayess:array";
import { next } from "jayess:iterator";
import { print } from "jayess:console";

function fail(reason) { throw reason; }

function pulls(iterator, value) {
  const step = next(iterator);
  return !step.done && step.value === value;
}

function exhausted(iterator) {
  const step = next(iterator);
  return step.done;
}

function* recover(payload, typed) {
  try {
    try {
      yield "before";
      if (typed) { fail(payload); }
      fail("legacy");
    } catch (value) {
      yield "handling";
      throw value;
    } finally {
      yield "cleanup";
    }
  } catch (value) {
    if (isArray(value)) {
      yield "array";
      value[0] = value[0] + value[1];
    }
    yield value;
  }
}

function checkRethrow() {
  const scores = [19, 23];
  const items = recover(scores, true);
  if (!pulls(items, "before") || !pulls(items, "handling")) { return false; }
  if (!pulls(items, "cleanup") || scores[0] !== 19) { return false; }
  if (!pulls(items, "array") || scores[0] !== 19) { return false; }
  if (!pulls(items, scores) || scores[0] !== 42 || !exhausted(items)) { return false; }

  const legacy = recover(scores, false);
  return pulls(legacy, "before") && pulls(legacy, "handling") &&
    pulls(legacy, "cleanup") && pulls(legacy, "legacy") && exhausted(legacy);
}

function* replace() {
  try {
    try { throw 19; }
    finally {
      yield 23;
      throw 42;
    }
  } catch (value) { yield value; }
}

function main() {
  if (!checkRethrow()) { return 1; }
  const items = replace();
  if (!pulls(items, 23) || !pulls(items, 42) || !exhausted(items)) { return 2; }
  print(42);
  return 42;
}
