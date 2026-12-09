import * as iterator from "jayess:iterator";

function* exchange(example) {
  const received = iterator.receive(yield 19, example);
  yield received?.score;
  return received;
}

function* relay(cursor) {
  try {
    return yield* cursor;
  } finally {
    yield 23;
  }
}

function* stages() {
  // The input to the first yield stays live while the example suspends.
  const received = iterator.receive(yield 1, (yield 2) ?? 0);
  yield received;
  yield iterator.receive(yield 3, 0);
}

function* plain(useValue) {
  const value = useValue ? 41 : null;
  if ((yield 1) !== value) { yield value + 1; }
}

export function checkSyncInput() {
  const example = { score: 0 };
  const payload = { score: 42 };
  const cursor = relay(exchange(example));
  if (iterator.next(cursor, payload).value !== 19) { return false; }
  if (iterator.next(cursor, payload).value !== 42) { return false; }
  if (iterator.next(cursor).value !== 23 || !iterator.next(cursor).done) { return false; }
  if (iterator.completion(cursor, example).value !== payload) { return false; }

  const alreadyStarted = exchange(example);
  iterator.next(alreadyStarted);
  const delegated = iterator.next(relay(alreadyStarted), payload);
  if (delegated.done || delegated.value !== null) { return false; }

  const staged = stages();
  if (iterator.next(staged).value !== 1 || iterator.next(staged, 42).value !== 2) { return false; }
  if (iterator.next(staged, 99).value !== 42 || iterator.next(staged).value !== 3) { return false; }
  const wrongShape = iterator.next(staged, "wrong shape");
  if (wrongShape.done || wrongShape.value !== null || !iterator.next(staged).done) { return false; }

  const ordinary = plain(true);
  return iterator.next(ordinary).value === 1 && iterator.next(ordinary, 41).value === 42;
}
