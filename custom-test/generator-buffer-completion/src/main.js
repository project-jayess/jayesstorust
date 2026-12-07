import { fromUtf8, isBytes, set, toUtf8 } from "jayess:bytes";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* keep(buffer) {
  try {
    return buffer;
  } finally {
    yield 19;
    yield 23;
  }
}

function* replace(buffer) {
  try {
    return buffer;
  } finally {
    yield 42;
    return false;
  }
}

function main() {
  const buffer = fromUtf8("a");
  const generator = keep(buffer);
  const first = next(generator);
  const early = completion(generator);
  const second = next(generator);
  if (first.value !== 19 || second.value !== 23 || early.done || early.value !== null) { return 1; }
  set(buffer, 0, 98);
  const end = next(generator);
  const finished = completion(generator);
  const returned = finished.value;
  if (!end.done || !finished.done || returned !== buffer) { return 2; }
  if (isBytes(returned)) {
    if (toUtf8(returned) !== "b") { return 3; }
  } else { return 4; }
  const overridden = replace(buffer);
  next(overridden);
  next(overridden);
  const result = completion(overridden);
  if (!result.done || result.value !== false) { return 5; }
  print(42);
  return 42;
}
