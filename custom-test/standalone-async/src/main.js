import { delay, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { pendingRead, loopWithCleanup } from "./tasks.js";
import { checksStorage } from "./ownership.js";

function main() {
  const history = { defaults: 0, cleanups: 0 };
  const task = pendingRead(history);
  if (history.defaults !== 1 || history.cleanups !== 0) { return 1; }

  const collect = async input => (await input) + (await delay(19, 1));
  const result = waitSync(collect(task)) + waitSync(loopWithCleanup(history));
  if (history.cleanups !== 3 || !checksStorage()) { return 2; }
  try {
    waitSync(task);
    return 3;
  } catch (reason) {
    if (reason !== "waitSync: task already consumed") { return 4; }
  }
  print(result);
  return result;
}
