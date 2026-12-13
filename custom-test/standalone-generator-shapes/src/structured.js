import { completion, next, receive } from "jayess:iterator";

function shape(record) {
  return record ? { label: "", data: [0, false] } : [0, false];
}

function* exchange() {
  return receive(yield 0, shape(true));
}

function* mutableExample() {
  const example = { label: 0 };
  example.label = "";
  return receive(yield 0, example);
}

export function testStructured() {
  const cursor = exchange();
  const payload = [42, true];
  next(cursor);
  if (!next(cursor, payload).done || completion(cursor, shape(true)).value !== payload) { return false; }

  const wrong = exchange();
  next(wrong);
  next(wrong, [42, "wrong"]);
  if (completion(wrong, shape(false)).value !== null) { return false; }

  const mutated = mutableExample();
  next(mutated);
  next(mutated, { label: 42 });
  return completion(mutated, { label: 0 }).value === null;
}
