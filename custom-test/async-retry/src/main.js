import { rejected, retry, sleep, waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const state = { attempts: 0 };
  const pending = retry(() => {
    state.attempts = state.attempts + 1;
    if (state.attempts === 1) { throw "first"; }
    if (state.attempts === 2) { return rejected("second"); }
    return 42;
  }, 3);
  if (state.attempts !== 0) { return 1; }
  if (waitSync(pending) !== 42 || state.attempts !== 3) { return 2; }

  const exhausted = retry(async () => {
    await sleep(0);
    state.attempts = state.attempts + 1;
    if (state.attempts === 4) { throw "earlier failure"; }
    throw "final failure";
  }, 2);
  try { waitSync(exhausted); return 3; } catch (message) {
    if (message !== "final failure" || state.attempts !== 5) { return 4; }
  }

  try { retry(() => 42, 1.5); return 5; } catch (message) {
    if (message !== "async.retry: expected a positive safe integer attempt count") { return 6; }
  }
  print(42);
  return 42;
}
