import { createCancellationToken, cancel, isCancelled, cancellationReason } from "jayess:async";
import { join, runSync, spawn } from "jayess:subprocess";
import { print } from "jayess:console";
import { argv } from "jayess:process";
import { sleep } from "jayess:thread";

function executable() {
  for (const arg of argv()) { return arg; }
  return "";
}

function main() {
  for (const arg of argv()) {
    if (arg === "--child") { sleep(15000); return 0; }
  }
  const token = createCancellationToken();
  const alias = token;
  if (alias !== token || token === createCancellationToken() || isCancelled(token) || cancellationReason(token) !== null) { return 1; }
  const options = { cancellationToken: token, timeoutMillis: 8000 };
  const first = spawn(executable(), ["--child"], options);
  const second = spawn(executable(), ["--child"], options);
  cancel(alias, "stopped");
  cancel(token, "ignored");
  if (!isCancelled(token) || cancellationReason(token) !== "stopped") { return 2; }
  const one = join(first);
  const two = join(second);
  if (!one.killed || one.timedOut || !two.killed || two.timedOut) { return 3; }
  try {
    runSync(executable(), ["--child"], options);
    return 4;
  } catch (message) {
    if (message !== "stopped") { return 5; }
  }
  print(42);
  return 42;
}
