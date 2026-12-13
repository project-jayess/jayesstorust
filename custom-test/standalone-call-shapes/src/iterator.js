import { completion, next, receive } from "jayess:iterator";

class Samples {
  select(depth) {
    if (depth === 0) { return 0; }
    if (depth === 1) { return ""; }
    return this.select(depth - 1);
  }
}

const sample = new Samples().select;

function* echo() { return receive(yield "ready", sample(0)); }

function nested(depth) {
  if (depth === 0) { return [0]; }
  return [nested(depth - 1)];
}

function* echoNested() { return receive(yield "ready", nested(0)); }

export function checkInput() {
  const cursor = echo();
  if (next(cursor).value !== "ready") { return false; }
  next(cursor, "done");
  if (completion(cursor, sample(0)).value !== "done") { return false; }

  const recursive = echoNested();
  next(recursive);
  next(recursive, [[42]]);
  return completion(recursive, nested(0)).value === null;
}
