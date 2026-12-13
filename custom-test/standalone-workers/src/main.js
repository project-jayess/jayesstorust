import { cancel, createCancellationToken, delay, race, spawn as work, timeout, waitSync } from "jayess:async";
import { fromArray, get } from "jayess:bytes";
import { print } from "jayess:console";
import { includes } from "jayess:string";
import { currentId, join, joinResult, spawn } from "jayess:thread";
import { reject, rejectTask, signal, sum } from "./worker.js";

function main() {
  const buffer = fromArray([23]);
  const pending = spawn(sum, [{ start: 19, buffer }]);
  const result = join(pending);
  if (result.worker === currentId() || get(buffer, 0) !== 23 || result.result !== 42) { return 1; }
  try { join(pending); return 2; } catch (reason) {
    if (!includes(reason, "already joined")) { return 3; }
  }
  const rejected = joinResult(spawn(reject, [{ code: 42 }]));
  if (rejected.ok || rejected.error.code !== 42) { return 4; }

  const ready = createCancellationToken();
  const waiting = work(signal, [ready]);
  cancel(ready, "done");
  if (waitSync(waiting) !== "done") { return 5; }
  try { waitSync(work(rejectTask, [[42]])); return 6; } catch (reason) {
    if (reason[0] !== 42) { return 7; }
  }

  const blocked = createCancellationToken();
  const winner = waitSync(race([work(signal, [blocked]), delay(42, 1)]));
  try { waitSync(timeout(work(signal, [blocked]), 0)); return 8; } catch (reason) {
    if (!includes(reason, "timed out")) { return 9; }
  }
  cancel(blocked, "stop waiting");
  print(winner);
  return winner;
}
