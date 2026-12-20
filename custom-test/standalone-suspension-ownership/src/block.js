import { next } from "jayess:iterator";

const shared = { cursor: null, points: 42 };
var callback = null;

function remember(reader) {
  callback = reader;
  reader();
}

function* calculate() {
  {
    var target = null;
    remember(() => { target = shared; return target.points; });
  }
  yield 42;
}

export function expiredLocal() {
  const cursor = calculate();
  if (next(cursor).value !== 42) { return false; }
  shared.cursor = cursor;
  return callback() === 42 && next(shared.cursor).done;
}
