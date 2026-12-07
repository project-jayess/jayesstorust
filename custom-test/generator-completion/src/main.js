import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* child() {
  yield 19;
  return "child";
}

function* parent(source) {
  yield* source;
  try {
    return "pending";
  } finally {
    yield 23;
    return 42;
  }
}

function main() {
  const source = child();
  const handle = parent(source);
  const before = completion(handle);
  if (before.done || before.value !== null) { return 1; }
  const first = next(handle);
  const second = next(handle);
  if (first.done || first.value !== 19 || second.done || second.value !== 23) { return 2; }
  const inner = completion(source);
  if (!inner.done || inner.value !== "child") { return 3; }
  const ended = next(handle);
  const outcome = completion(handle);
  if (!ended.done || ended.value !== null || !outcome.done || outcome.value !== 42) { return 4; }
  const again = completion(handle);
  if (!again.done || again.value !== 42) { return 5; }
  print(42);
  return 42;
}
