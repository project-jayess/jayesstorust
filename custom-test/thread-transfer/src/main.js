import * as thread from "jayess:thread";
import { print } from "jayess:console";

function processJob(job, enabled) {
  if (!enabled) { return null; }
  job.score = job.score + 2;
  return { label: job.label, score: job.score, flags: [enabled, null] };
}

function select(value) {
  return value ? "yes" : false;
}

function finish(handle) {
  return thread.join(handle);
}

function main() {
  const input = { label: "job", score: 40 };
  const live = thread.spawn(processJob, [input, true]);
  const off = thread.spawn(processJob, [input, false]);
  input.score = 9;
  const result = finish(live);
  if (thread.join(off) !== null || result?.label !== "job" || result?.score !== 42 || input.score !== 9) { return 1; }
  if (finish(thread.spawn(select, [true])) !== "yes" || finish(thread.spawn(select, [false])) !== false) { return 2; }
  print(result?.score);
  return 42;
}
