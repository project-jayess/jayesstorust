import { ok, runSync } from "jayess:subprocess";
import { argv } from "jayess:process";
import { sleep } from "jayess:thread";
import { readStdin, write, print } from "jayess:console";

function executable() {
  for (const item of argv()) { return item; }
  return "";
}

function main() {
  for (const item of argv()) {
    if (item === "--slow-child") {
      write("started");
      sleep(15000);
      return 0;
    }
    if (item === "--echo-child") {
      write(readStdin());
      return 0;
    }
  }
  const slow = runSync(executable(), ["--slow-child"], { timeoutMillis: 1000 });
  if (!slow.killed || !slow.timedOut || ok(slow) || slow.stdout !== "started") { return 1; }
  const quick = runSync(executable(), ["--echo-child"], { timeoutMillis: 5000, stdin: "ready" });
  if (!ok(quick) || quick.timedOut || quick.stdout !== "ready") { return 2; }
  try {
    runSync(executable(), [], { timeoutMillis: -1 });
    return 3;
  } catch (message) { if (message === "") { return 4; } }
  print(42);
  return 42;
}
