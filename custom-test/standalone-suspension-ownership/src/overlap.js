import { allSettledConcurrent, cancel, createCancellationToken, race, waitSync, whenCancelled } from "jayess:async";
import { next } from "jayess:iterator";
import { includes } from "jayess:string";

const shared = { cursor: null, points: 21 };
var firstFinished = false;

function read(record, ignored) { return record.points; }

async function hold(token, first) {
  const points = read(shared, await whenCancelled(token));
  if (first) { firstFinished = true; }
  return points;
}

async function* calculate(first, second) {
  const results = await allSettledConcurrent([hold(first, true), hold(second, false)]);
  yield results[0].value + results[1].value;
}

async function signal(token) { cancel(token, "continue"); return 1; }
async function checkpoint() { return firstFinished; }

function rejectsCycle(cursor) {
  try { shared.cursor = cursor; }
  catch (message) { return includes(message, "Cyclic container storage") && shared.cursor === null; }
  return false;
}

export function overlappingEvaluations() {
  const first = createCancellationToken();
  const second = createCancellationToken();
  const cursor = calculate(first, second);
  if (waitSync(race([next(cursor), signal(first)])) !== 1) { return false; }
  if (!waitSync(race([next(cursor), checkpoint()])) || !rejectsCycle(cursor)) { return false; }
  cancel(second, "continue");
  if (waitSync(next(cursor)).value !== 42) { return false; }
  shared.cursor = cursor;
  return waitSync(next(shared.cursor)).done;
}
