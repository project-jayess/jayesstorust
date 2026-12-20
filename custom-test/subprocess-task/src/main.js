import { waitSync } from "jayess:async";
import { run } from "jayess:subprocess";
import { argv } from "jayess:process";
import { print, write } from "jayess:console";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";
import { sleep } from "jayess:thread";

function main() {
  var executable = "";
  const marker = "jayess-subprocess-task.ready";
  for (const argument of argv()) {
    if (argument === "--child") {
      writeTextSync(marker, "ready");
      write("é");
      return 0;
    }
    if (executable === "") { executable = argument; }
  }
  if (existsSync(marker)) { return 1; }
  const task = run(executable, ["--child"], { timeoutMillis: 5000 });
  var attempts = 0;
  while (!existsSync(marker) && attempts < 500) {
    sleep(5);
    attempts = attempts + 1;
  }
  if (!existsSync(marker)) { return 2; }
  const alias = task;
  const result = waitSync(alias);
  removeSync(marker);
  if (result.exitCode !== 0 || result.stdout !== "é") { return 3; }
  try { waitSync(task); return 4; } catch (message) {
    if (message !== "async.waitSync: task already consumed" && message !== "waitSync: task already consumed") { return 5; }
  }
  print(42);
  return 42;
}

