import { cancel, createCancellationToken, race, waitSync, whenCancelled } from "jayess:async";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { Round } from "./producer.js";

async function run() {
  const entered = createCancellationToken();
  const release = createCancellationToken();
  const round = new Round();
  const produce = round.points;
  const cursor = produce(entered, release);
  const first = await next(cursor);
  await race([next(cursor, 23), whenCancelled(entered)]);
  cancel(release);
  var total = first.value;
  for await (const points of cursor) { total = total + points; }
  if (completion(cursor).value !== "finished" || total !== 42) { return 1; }
  print(total);
  return total;
}

function main() {
  return waitSync(run());
}
