import { all, allSettled, rejected, resolved, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { map, range } from "jayess:iter";

function main() {
  const state = { runs: 0 };
  const count = async () => {
    state.runs = state.runs + 1;
    return 19;
  };
  const inputs = [count(), resolved("ready")];
  const pending = all(inputs);
  inputs[0] = resolved(0);
  if (state.runs !== 0) { return 1; }
  const [number, text] = waitSync(pending);
  if (number !== 19 || text !== "ready" || state.runs !== 1) { return 2; }

  const later = count();
  try { waitSync(all([rejected("stop"), later])); return 3; } catch (reason) {
    if (reason !== "stop" || state.runs !== 1) { return 4; }
  }

  const [empty, failure, success, duplicate] = waitSync(allSettled([resolved(null), rejected("bad"), later, later]));
  if (empty.status !== "fulfilled" || empty.value !== null || empty.reason !== null) { return 5; }
  if (failure.status !== "rejected" || failure.reason !== "bad" || failure.value !== null) { return 6; }
  if (success.status !== "fulfilled" || success.value !== 19 || success.reason !== null) { return 7; }
  if (state.runs !== 2 || duplicate.reason !== "async.allSettled: task already consumed") { return 8; }

  const handles = map(range(0, 2, 1), index => {
    if (index === 0) { return resolved("ready"); }
    return resolved(23);
  });
  var index = 0;
  for (const value of waitSync(all(handles))) {
    if (index === 0 && value !== "ready") { return 9; }
    if (index === 1 && value !== 23) { return 10; }
    index = index + 1;
  }
  if (index !== 2) { return 11; }
  for (const _ of waitSync(allSettled([]))) { return 12; }
  print(42);
  return 42;
}
