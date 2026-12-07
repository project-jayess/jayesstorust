import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function select(trace) {
  trace.selected = true;
  return 23;
}

function* operands(trace) {
  if (!(yield "branch")) yield 19;
  switch ((yield "switch") ?? select(trace)) {
    case 23: yield 23; break;
    default: throw "wrong arm";
  }
  for (const value of ((yield "values") ?? [1, 2])) yield value;
  for (const key in ((yield "keys") ?? { score: 42 })) yield key;
  return (yield "return") ?? 42;
}

function* counted() {
  for (var i = (yield "init") ?? 0; (yield i) ?? (i < 2); i = (yield "update") ?? (i + 1)) {
    try {
      if (i === 0) continue;
      yield i + 20;
    } finally {
      yield "cleanup";
    }
  }
}

function* postTest() {
  var count = 0;
  do {
    count++;
    yield count;
    if (count === 1) continue;
  } while ((yield "test") ?? (count < 2));
}

function matches(iterator, expected) {
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return false; }
  }
  const end = next(iterator);
  return end.done;
}

function main() {
  const trace = { selected: false };
  const items = operands(trace);
  const test = next(items);
  const first = next(items);
  const arm = next(items);
  if (test.value !== "branch" || first.value !== 19 || arm.value !== "switch" || trace.selected) { return 1; }
  if (!matches(items, [23, "values", 1, 2, "keys", "score", "return"]) || !trace.selected) { return 2; }
  const result = completion(items, 0);
  if (!result.done || result.value !== 42) { return 3; }
  if (!matches(counted(), ["init", 0, "cleanup", "update", 1, 21, "cleanup", "update", 2])) { return 4; }
  if (!matches(postTest(), [1, "test", 2, "test"])) { return 5; }
  print(42);
  return 42;
}
