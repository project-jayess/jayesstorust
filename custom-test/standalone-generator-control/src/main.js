import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* selected(points) {
  outer: scan: for (const key in points) {
    try {
      if (key === "z") continue scan;
      yield points[key];
      break outer;
    } finally {
      yield 9;
    }
  }
}

function* recovered() {
  try {
    try { throw { score: 3 }; }
    finally { yield 0; }
  } catch (reason) {
    return reason.score;
  }
}

function main() {
  const start = { z: 0 };
  const cursor = selected({ ...start, a: 21, b: 99 });
  var score = 0;
  for (const value of cursor) score = score + value;

  const handler = recovered();
  if (next(handler).value !== 0 || !next(handler).done) { return 1; }
  ready: {
    if (completion(handler).value === 3) break ready;
    return 2;
  }
  const total = score + completion(handler).value;
  print(total);
  return total;
}
