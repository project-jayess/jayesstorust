import { ok, requireSuccess, runSync } from "jayess:subprocess";
import * as host from "jayess:process";
import * as path from "jayess:path";
import { error, print, write } from "jayess:console";

function firstArgument() {
  var index = 0;
  for (const argument of host.argv()) {
    if (index === 1) { return argument; }
    index = index + 1;
  }
  return "";
}

function executable() {
  for (const argument of host.argv()) { return path.resolve(argument); }
  return "";
}

function main() {
  if (firstArgument() === "child & literal") {
    if (host.getEnv("JAYESS_CHILD_PROBE") !== "ready") { return 2; }
    write(host.cwd());
    error("child stderr");
    return 7;
  }
  const before = host.getEnv("JAYESS_CHILD_PROBE");
  const cwd = path.resolve("..");
  const result = runSync(executable(), ["child & literal"], { cwd: cwd, env: { JAYESS_CHILD_PROBE: "ready" } });
  if (result.exitCode !== 7 || result.killed || result.timedOut) { return 3; }
  if (result.stdout !== cwd || result.stderr !== "child stderr\n") { return 4; }
  if (host.getEnv("JAYESS_CHILD_PROBE") !== before) { return 5; }
  if (ok(result) || ok({ killed: true, exitCode: 0 }) || ok({ killed: false, exitCode: null })) { return 9; }
  try {
    requireSuccess(result);
    return 10;
  } catch (message) {
    if (message !== result.stderr) { return 11; }
  }
  const success = { killed: false, exitCode: 0, stderr: "", extra: 42 };
  const checked = requireSuccess(success);
  if (!ok(checked) || checked !== success || checked.extra !== 42) { return 12; }
  try { runSync("", []); return 6; } catch (message) { if (message === "") { return 8; } }
  print(42);
  return 42;
}
