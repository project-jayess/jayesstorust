import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* items(takeFirst) {
  var pulls = 0;
  if (takeFirst) yield 19;
  else if ((yield 19)) yield 90;
  else pulls++;
  try {
    selected: switch (yield 23) {
      case 23: yield 91;
      case null:
        if (pulls !== 1 && !takeFirst) yield 92;
        break selected;
      default: yield 93;
    }
  } finally {
    if (yield 0) yield 94;
  }
  return 42;
}

function verify(iterator) {
  const first = next(iterator);
  const second = next(iterator);
  const cleanup = next(iterator);
  if (first.done || first.value !== 19 || second.done || second.value !== 23) { return false; }
  const pending = completion(iterator, 0);
  if (cleanup.done || cleanup.value !== 0 || pending.done) { return false; }
  const end = next(iterator);
  const result = completion(iterator, 0);
  return end.done && result.value === 42;
}

function main() {
  if (!verify(items(false)) || !verify(items(true))) { return 1; }
  print(42);
  return 42;
}
