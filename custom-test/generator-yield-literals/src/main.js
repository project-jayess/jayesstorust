import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function mark(trace, value) {
  trace.reads = trace.reads + 1;
  return value;
}

function* scores(trace) {
  const [first, second] = [...((yield "array") ?? [19]), mark(trace, 23)];
  const { sum } = { [(yield "key") ?? "sum"]: mark(trace, first + second) };
  const label = `score=${(yield "format") ?? sum}:${mark(trace, 0)}`;
  return { score: sum, label };
}

function* notices() {
  const [empty, score] = [yield, 42];
  yield (yield empty) ?? score;
  yield* (yield "delegating") ?? [score + 1];
  throw `stopped:${(yield "warning") ?? score}`;
}

function verifyNotices() {
  const iterator = notices();
  for (const value of [null, null, 42, "delegating", 43, "warning"]) {
    const step = next(iterator);
    if (step.done || step.value !== value) { return false; }
  }
  try { next(iterator); return false; } catch (message) {
    return message === "stopped:42";
  }
}

function main() {
  const trace = { reads: 0 };
  const scoresIterator = scores(trace);
  const arrayStep = next(scoresIterator);
  if (arrayStep.value !== "array" || trace.reads !== 0) { return 1; }
  const keyStep = next(scoresIterator);
  if (keyStep.value !== "key" || trace.reads !== 1) { return 2; }
  const formatStep = next(scoresIterator);
  if (formatStep.value !== "format" || trace.reads !== 2) { return 3; }
  const end = next(scoresIterator);
  if (!end.done || trace.reads !== 3) { return 4; }
  const result = completion(scoresIterator, { score: 0, label: "" });
  if (result.value?.score !== 42 || result.value?.label !== "score=42:0") { return 5; }

  if (!verifyNotices()) { return 6; }
  print(42);
  return 42;
}
