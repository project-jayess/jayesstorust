import { next, receive } from "jayess:iterator";
import { includes } from "jayess:string";

const assigned = { cursor: null, points: 0 };
const unpacked = { cursor: null, points: 42, missing: null };

function* assignPoints() {
  assigned.points = receive(yield 19, 0);
  yield assigned.points;
}

function* unpackPoints() {
  const { points, missing = yield 19 } = unpacked;
  yield points;
}

function guardedOperand(record, cursor, value) {
  if (next(cursor).value !== 19) { return false; }
  var rejected = false;
  try { record.cursor = cursor; }
  catch (message) { rejected = includes(message, "Cyclic container storage"); }
  if (!rejected || record.cursor !== null || next(cursor, value).value !== 42) { return false; }
  record.cursor = cursor;
  return next(record.cursor).done;
}

export function suspendedOperands() {
  return guardedOperand(assigned, assignPoints(), 42) && guardedOperand(unpacked, unpackPoints(), null);
}
