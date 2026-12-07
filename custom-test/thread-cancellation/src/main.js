import { cancel, cancellationReason, createCancellationToken } from "jayess:async";
import { print } from "jayess:console";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";
import { argv } from "jayess:process";
import { runSync } from "jayess:subprocess";
import { join, sleep, spawn } from "jayess:thread";

function stopAfterLaunch(context) {
  for (var attempt = 0; attempt < 500; attempt = attempt + 1) {
    if (existsSync(context.marker)) {
      cancel(context.token, "worker cancelled");
      return context.token;
    }
    sleep(10);
  }
  return context.token;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") {
      writeTextSync("thread-cancellation.ready", "ready");
      sleep(15000);
      return 0;
    }
    if (executable === "") { executable = arg; }
  }
  const marker = "thread-cancellation.ready";
  if (existsSync(marker)) { return 1; }
  const token = createCancellationToken();
  const worker = spawn(stopAfterLaunch, [{ token: token, marker: marker }]);
  const result = runSync(executable, ["--child"], { cancellationToken: token, timeoutMillis: 8000 });
  const returned = join(worker);
  if (existsSync(marker)) { removeSync(marker); }
  if (returned !== token || !result.killed || result.timedOut || cancellationReason(token) !== "worker cancelled") { return 2; }
  print(42);
  return 42;
}
