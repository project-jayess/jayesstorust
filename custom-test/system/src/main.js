import { args, cwd, exitCode, getEnv, hasEnv } from "./status.js";
import { exit } from "jayess:process";
import { print } from "jayess:console";

function main() {
  if (cwd() === "" || hasEnv("JAYESS_SYSTEM_PROBE") !== (getEnv("JAYESS_SYSTEM_PROBE") !== null)) {
    return 2;
  }
  var mode = "";
  var index = 0;
  for (const arg of args()) {
    if (index === 1) { mode = arg; }
    index = index + 1;
  }
  if (mode === "fallback") { return 7; }
  if (exitCode(3) !== 3) { exit(2); }
  if (exitCode(42) !== 42) { exit(2); }
  try { exitCode(1.5); exit(2); } catch (message) {}
  if (mode === "immediate") { exit(9); }
  if (mode === "exception") { throw "probe exception"; }
  print(42);
  return 7;
}
