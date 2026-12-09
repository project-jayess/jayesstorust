import { cancel, createCancellationToken, race, whenCancelled } from "jayess:async";
import { completion, next, receive } from "jayess:iterator";

async function* exchange(started, permit) {
  const received = receive(yield 19, 0);
  cancel(started, "started");
  await whenCancelled(permit);
  yield received;
  return received;
}

function* syncExchange() {
  yield receive(yield 23, 0);
}

async function* relay(cursor) {
  yield* syncExchange();
  return yield* cursor;
}

export async function checkAsyncInput() {
  const started = createCancellationToken();
  const permit = createCancellationToken();
  const cursor = relay(exchange(started, permit));
  if ((await next(cursor, 100)).value !== 23 || (await next(cursor, 24)).value !== 24) { return false; }
  if ((await next(cursor)).value !== 19) { return false; }
  if ((await race([next(cursor, 42), whenCancelled(started)])) !== "started") { return false; }
  cancel(permit, "continue");
  if ((await next(cursor, 99)).value !== 42 || !(await next(cursor)).done) { return false; }
  return completion(cursor).value === 42;
}
