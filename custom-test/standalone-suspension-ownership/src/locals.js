import { next } from "jayess:iterator";
import { includes } from "jayess:string";

const first = { cursor: null, points: 21 };
const second = { cursor: null, points: 21 };

function* calculate() {
  var current = first;
  {
    const previous = current;
    current = second;
    yield previous.points + current.points;
  }
  current = null;
  yield 42;
}

function rejects(record, cursor) {
  try { record.cursor = cursor; }
  catch (message) { return includes(message, "Cyclic container storage") && record.cursor === null; }
  return false;
}

export function ordinaryLocals() {
  const cursor = calculate();
  if (next(cursor).value !== 42 || !rejects(first, cursor) || !rejects(second, cursor)) { return false; }
  if (next(cursor).value !== 42) { return false; }
  first.cursor = cursor;
  second.cursor = cursor;
  return next(second.cursor).done;
}
