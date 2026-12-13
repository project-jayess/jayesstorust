import { next } from "jayess:iterator";
import { includes } from "jayess:string";

const discarded = { cursor: null, points: 42 };
const initialized = { cursor: null, points: 42 };
const tested = { cursor: null, enabled: true };
const yielded = { cursor: null, points: 42 };
const retained = { cursor: null };

function* temporaryExpressions() {
  discarded.points;
  const value = initialized.points;
  if (tested.enabled) { yield yielded.points; }
  discarded.points;
  return value;
}

function* retainedResult() {
  const value = retained;
  yield 42;
  return value;
}

export function observedExpressions() {
  const cursor = temporaryExpressions();
  if (next(cursor).value !== 42) { return false; }
  discarded.cursor = cursor;
  initialized.cursor = cursor;
  tested.cursor = cursor;
  yielded.cursor = cursor;
  if (!next(cursor).done) { return false; }

  const stillOwns = retainedResult();
  next(stillOwns);
  try { retained.cursor = stillOwns; }
  catch (reason) { return includes(reason, "Cyclic container storage") && retained.cursor === null && next(stillOwns).done; }
  return false;
}
