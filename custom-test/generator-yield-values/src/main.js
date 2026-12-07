import { next, completion } from "jayess:iterator";
import { print } from "jayess:console";

function mark(trace, value) {
  trace.steps = trace.steps + 1;
  return value;
}

function* values(trace) {
  try {
    const resumed = (yield mark(trace, 19));
    if (resumed !== null) { throw "unexpected initializer value"; }
    var assigned = 1;
    if (true) assigned = yield mark(trace, 23);
    if (assigned !== null) { throw "unexpected assignment value"; }
    return (yield mark(trace, 0));
  } finally {
    yield mark(trace, 0);
  }
}

function main() {
  const trace = { steps: 0 };
  const iterator = values(trace);
  if (trace.steps !== 0) { return 1; }
  const first = next(iterator);
  const second = next(iterator);
  if (first.done || first.value !== 19 || second.done || second.value !== 23 || trace.steps !== 2) { return 2; }
  const last = next(iterator);
  const early = completion(iterator);
  if (last.done || last.value !== 0 || early.done || trace.steps !== 3) { return 3; }
  const cleanup = next(iterator);
  if (cleanup.done || cleanup.value !== 0 || trace.steps !== 4) { return 4; }
  const end = next(iterator);
  const result = completion(iterator);
  if (!end.done || !result.done || result.value !== null) { return 5; }
  const score = (first.value ?? 0) + (second.value ?? 0);
  print(score);
  return score;
}
