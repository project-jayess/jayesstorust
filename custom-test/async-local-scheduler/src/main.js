import { allSettledConcurrent, delay, resolved, waitSync } from "jayess:async";
import { create } from "jayess:channel";
import { print } from "jayess:console";
import { map, range } from "jayess:iter";
import { rejectAfterWait, score, signal } from "./bodies.js";
import { checkCancellation } from "./cancellation.js";

function checkSequence() {
  const tasks = map(range(0, 2, 1), index => {
    if (index === 0) { return delay("slow", 2); }
    return resolved(42);
  });
  var index = 0;
  for (const result of waitSync(allSettledConcurrent(tasks))) {
    if (result.status !== "fulfilled") { return false; }
    if (index === 0 && result.value !== "slow") { return false; }
    if (index === 1 && result.value !== 42) { return false; }
    index = index + 1;
  }
  return index === 2;
}

function main() {
  const state = { score: 23, started: false, cleaned: 0 };
  const gate = create(false);
  const batch = allSettledConcurrent([score(state, gate), signal(state, gate), rejectAfterWait()]);
  if (state.started) { return 1; }
  const [points, notice, failure] = waitSync(batch);
  if (points.status !== "fulfilled" || points.value !== 42 || notice.value !== "released") { return 2; }
  if (failure.status !== "rejected" || failure.reason !== 23 || state.cleaned !== 1) { return 3; }
  if (!checkSequence()) { return 4; }
  if (!waitSync(checkCancellation())) { return 5; }
  print(42);
  return 42;
}
