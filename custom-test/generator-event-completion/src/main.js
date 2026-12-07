import * as events from "jayess:events";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(emitter) {
  try { return { emitter: emitter }; }
  finally { yield 1; }
}

function main() {
  const emitter = events.create(0);
  var total = 0;
  const iterator = finish(emitter);
  const example = { emitter: events.create(0) };
  next(iterator);
  const pending = completion(iterator, example);
  if (pending.done) { return 1; }
  events.once(emitter, "score", (value) => { total = total + value; });
  next(iterator);
  const done = completion(iterator, example);
  const result = done.value;
  if (!done.done || result === null || result.emitter !== emitter) { return 2; }
  const mismatch = completion(iterator, { emitter: events.create("") });
  if (mismatch.value !== null) { return 3; }
  if (events.emit(result.emitter, "score", 42) !== 1 || events.listenerCount(emitter, "score") !== 0) { return 4; }
  print(total);
  return total;
}
