import { completion, next } from "jayess:iterator";

function* iterate() {
  var count = 0;
  var score = 0;
  for (const [base = (yield "initialize") ?? 19] = [null]; count < 1;
       [count = (yield "update") ?? 1] = [null]) {
    for (const [points = (yield "element") ?? 23] of [[null]]) {
      score = base + points;
    }
    try {
      continue;
    } finally {
      yield "cleanup";
    }
  }
  return score;
}

export function checkLoops() {
  const it = iterate();
  for (const expected of ["initialize", "element", "cleanup", "update"]) {
    const result = next(it);
    if (result.done || result.value !== expected) { return false; }
  }
  const end = next(it);
  const result = completion(it, 0);
  return end.done && result.value === 42;
}
