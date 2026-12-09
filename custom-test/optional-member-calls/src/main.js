import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function add(points) { return points + 19; }
function subtract(points) { return points - 19; }

class Counter {
  base = 19;
  total(points) { return this.base + points; }
}

function readCounter(counter, present) {
  const receiver = present ? counter : null;
  return receiver?.total(23) ?? 0;
}

function readRecord(record, options, present) {
  const receiver = present ? record : null;
  const selection = options;
  const read = function* () {
    return receiver?.[(yield "key") ?? selection.key]((yield "points") ?? 23) ?? 0;
  };
  return read();
}

function main() {
  const counter = new Counter();
  if (readCounter(counter, true) !== 42 || readCounter(counter, false) !== 0) { return 1; }
  const record = { add, subtract };
  const options = { key: "add" };
  const cursor = readRecord(record, options, true);
  const key = next(cursor);
  const points = next(cursor);
  if (key.value !== "key" || points.value !== "points") { return 2; }
  options.key = "subtract";
  const finished = next(cursor);
  const skipped = next(readRecord(record, options, false));
  if (!finished.done || !skipped.done) { return 3; }
  const returned = completion(cursor, 0);
  const result = returned.value ?? 0;
  print(result);
  return result;
}
