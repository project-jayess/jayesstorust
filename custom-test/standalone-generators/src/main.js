import { print } from "jayess:console";
import { completion, next, receive } from "jayess:iterator";

var started = 0;

function* reply() {
  started = started + 1;
  const extra = receive(yield 19, 0);
  try {
    yield;
    return { points: extra };
  } finally {
    yield "cleanup";
  }
}

function* forward(source) {
  const response = yield* source;
  return response?.points ?? 0;
}

function main() {
  const source = reply();
  const cursor = forward(source);
  if (started !== 0 || completion(cursor).done) { return 1; }
  const first = next(cursor);
  const middle = next(cursor, 23);
  if (first.done || first.value !== 19 || middle.done || middle.value !== null) { return 2; }
  for (const marker of cursor) {
    if (marker !== "cleanup") { return 3; }
    break;
  }
  if (completion(cursor).done || !next(cursor).done || !next(source).done) { return 4; }
  const data = completion(source, { points: 0 }).value;
  const answer = first.value + completion(cursor).value;
  if (data.points !== 23 || started !== 1) { return 5; }
  print(answer);
  return answer;
}
