import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* sample(stop) {
  var state = 17;
  while (yield state) yield 90;
  for (var i = 2; (yield state + i); state++) yield 91;

  outer: do {
    try {
      yield "body";
      if (stop) break outer;
      continue outer;
    } finally {
      yield "cleanup";
      state = state + 6;
    }
  } while (yield state);
  return 42;
}

function verify(stop) {
  const generator = sample(stop);
  const whileTest = next(generator);
  const forTest = next(generator);
  const body = next(generator);
  const cleanup = next(generator);
  const finalTest = next(generator);
  if (whileTest.value !== 17 || forTest.value !== 19) { return false; }
  if (body.value !== "body" || cleanup.value !== "cleanup") { return false; }
  if (!stop) {
    if (finalTest.done || finalTest.value !== 23) { return false; }
    const end = next(generator);
    if (!end.done) { return false; }
  } else if (!finalTest.done) { return false; }
  const result = completion(generator, 0);
  return result.done && result.value === 42;
}

function main() {
  if (!verify(false) || !verify(true)) { return 1; }
  print(42);
  return 42;
}
