import { print } from "jayess:console";
import { next } from "jayess:iterator";

function* values() {
  yield null;
  yield 19;
  yield 23;
}

function* nullOnly() { yield null; }

function main() {
  const iterator = values();
  const alias = iterator;
  const first = next(alias);
  if (first.done || first.value !== null) { return 1; }
  var sum = 0;
  for (const item of iterator) { sum = sum + (item ?? 0); break; }
  const last = next(alias);
  const value = last.value;
  if (sum !== 19 || last.done || value === null) { return 2; }
  const end = next(iterator);
  const again = next(alias);
  if (!end.done || end.value !== null || !again.done) { return 3; }
  const only = nullOnly();
  const yielded = next(only);
  const closed = next(only);
  if (yielded.done || !closed.done) { return 4; }
  const result = sum + value;
  print(result);
  return result;
}
