import { next } from "jayess:iterator";
import { includes } from "jayess:string";

const alias = { cursor: null };

function* sample() {
  var saved = null;
  (() => { saved = alias; })();
  yield 42;
  return saved;
}

export function sharedBinding() {
  const cursor = sample();
  if (next(cursor).value !== 42) { return false; }
  try { alias.cursor = cursor; }
  catch (message) { return includes(message, "Cyclic container storage") && alias.cursor === null && next(cursor).done; }
  return false;
}
