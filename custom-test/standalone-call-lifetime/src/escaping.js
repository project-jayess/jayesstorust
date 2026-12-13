import { completion, next } from "jayess:iterator";
import { includes } from "jayess:string";

const returned = { cursor: null };
const thrown = { cursor: null };

function getRecord() { return returned; }
function throwRecord() { throw thrown; }

function* keepReturn() {
  const saved = getRecord();
  yield 1;
  return saved;
}

function* keepThrow() {
  try { throwRecord(); }
  finally { yield 1; }
}

function rejects(record, cursor) {
  try { record.cursor = cursor; }
  catch (reason) { return includes(reason, "Cyclic container storage") && record.cursor === null; }
  return false;
}

export function escapingValues() {
  const current = keepReturn();
  next(current);
  if (!rejects(returned, current) || !next(current).done || completion(current, { cursor: null }).value !== returned) {
    return false;
  }
  const pending = keepThrow();
  next(pending);
  if (!rejects(thrown, pending)) { return false; }
  try { next(pending); }
  catch (reason) { return reason === thrown; }
  return false;
}
