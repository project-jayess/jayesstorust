import { next } from "jayess:iterator";
import { print } from "jayess:console";

function* items(trace) {
  const slot = "outer";
  outer: for (var slot = yield 19; trace.runs < 3; slot = yield "update") {
    if (slot !== null) { throw "unexpected resumed value"; }
    trace.runs = trace.runs + 1;
    if (trace.runs === 3) break outer;
    slot = trace.runs;
    try {
      yield trace.runs;
      if (trace.runs === 1) continue outer;
    } finally {
      yield "cleanup";
    }
  }
  if (slot === "outer") yield 23;
}

function main() {
  const trace = { runs: 0 };
  const iterator = items(trace);
  const first = next(iterator);
  if (first.done || first.value !== 19 || trace.runs !== 0) { return 1; }
  var count = 0;
  for (const value of iterator) {
    if (count === 0 && value !== 1) { return 2; }
    if (count === 3 && value !== 2) { return 3; }
    if ((count === 1 || count === 4) && value !== "cleanup") { return 4; }
    if ((count === 2 || count === 5) && value !== "update") { return 5; }
    if (count === 6 && value !== 23) { return 6; }
    count++;
  }
  if (count !== 7 || trace.runs !== 3) { return 7; }
  print(42);
  return 42;
}
