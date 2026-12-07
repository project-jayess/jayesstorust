import * as thread from "jayess:thread";
import { print } from "jayess:console";

function worker(delay) {
  thread.sleep(delay);
  return { score: 42 };
}

function empty() {
  return null;
}

function main() {
  const failed = thread.joinResult(thread.spawn(worker, [-1]));
  if (failed.ok || failed.value !== null || failed.error !== "Jayess sleep requires whole nonnegative milliseconds") { return 1; }
  const success = thread.joinResult(thread.spawn(worker, [0]));
  if (!success.ok || success.error !== null || success.value?.score !== 42) { return 2; }
  const nothing = thread.joinResult(thread.spawn(empty, []));
  if (!nothing.ok || nothing.error !== null || nothing.value !== null) { return 3; }
  print(42);
  return 42;
}
