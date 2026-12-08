import { exclusive } from "rust:iterator-probe";
import { chain, range } from "jayess:iter";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* keep(record) {
  try {
    return record;
  } finally {
    yield 1;
  }
}

function* other() { yield 99; }

function* chooseAcrossYield(cursor) {
  return cursor || ((yield 2) ?? other());
}

function choose(useFirst, first, second) {
  return useFirst ? first : second;
}

function main() {
  const cursor = chain(range(19, 20, 1), exclusive(23, 24));
  const record = { cursor };
  const handle = keep(record);
  const cleanup = next(handle);
  const pending = completion(handle, record);
  if (cleanup.value !== 1 || pending.done || pending.value !== null) { return 1; }

  const head = next(cursor);
  const end = next(handle);
  const result = completion(handle, record);
  const returned = result.value;
  if (!end.done || !result.done || returned === null || returned !== record) { return 2; }
  const tail = next(returned.cursor);
  const exhausted = next(cursor);
  if (head.value !== 19 || tail.value !== 23 || !exhausted.done) { return 3; }

  const merged = choose(true, cursor, other());
  const logical = cursor || other();
  if (merged !== cursor || logical !== cursor) { return 4; }
  const mixed = chooseAcrossYield(cursor);
  const skipped = next(mixed);
  const erased = completion(mixed, cursor);
  if (!skipped.done || erased.value !== null) { return 5; }
  print(42);
  return 42;
}
