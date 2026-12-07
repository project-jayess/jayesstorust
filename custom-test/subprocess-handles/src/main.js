import { spawn, join, kill, ok } from "jayess:subprocess";
import { argv } from "jayess:process";
import { readStdin, write, print } from "jayess:console";
import { sleep } from "jayess:thread";

function executable() {
  for (const arg of argv()) { return arg; }
  return "";
}

function launch(mode) {
  return spawn(executable(), [mode], { stdin: "input" });
}

function main() {
  for (const arg of argv()) {
    if (arg === "--echo-child") { write(readStdin()); return 0; }
    if (arg === "--slow-child") { sleep(15000); return 0; }
  }
  const echo = launch("--echo-child");
  const alias = echo;
  const result = join(alias);
  if (!ok(result) || result.stdout !== "input") { return 1; }
  try { join(echo); return 2; } catch (message) { if (message === "") { return 3; } }
  const slow = launch("--slow-child");
  kill(slow);
  kill(slow);
  const stopped = join(slow);
  if (ok(stopped) || !stopped.killed || stopped.timedOut) { return 4; }
  try { kill(slow); return 5; } catch (message) { if (message === "") { return 6; } }
  print(42);
  return 42;
}
