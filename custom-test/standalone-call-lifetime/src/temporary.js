import { next } from "jayess:iterator";

const visited = { cursor: null, points: 42 };

function readOnce() { return visited.points; }

function* sample() { yield readOnce(); }

function consumeInner() {
  const inner = sample();
  return next(inner).value;
}

function* outside() { yield consumeInner(); }

export function temporaryRead() {
  const cursor = outside();
  if (next(cursor).value !== 42) { return false; }
  visited.cursor = cursor;
  return next(visited.cursor).done;
}
