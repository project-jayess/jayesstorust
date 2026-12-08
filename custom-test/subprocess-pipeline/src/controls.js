import { cancel, createCancellationToken, waitSync } from "jayess:async";
import { print } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import { runPipelineSync, spawnPipeline } from "jayess:subprocess";
import { sleep } from "jayess:thread";
import { setTimeout } from "jayess:timers";
import { child, started, unexpected, waitFor } from "./child.js";

const secondStarted = "pipeline-second-started.flag";

function budgetChild(mode) {
  if (mode === "budget first") { sleep(1500); return 0; }
  if (mode === "budget second") {
    fs.writeTextSync(secondStarted, "ready");
    sleep(1500);
    return 0;
  }
  return child(mode);
}

function preflight(executable) {
  const stages = [{ executable, args: ["unexpected"] }];
  const token = createCancellationToken();
  cancel(token, "cancelled before launch");
  try {
    spawnPipeline(stages, 4, { cancellationToken: token, timeoutMillis: 0 });
    return false;
  } catch (message) {
    if (message !== "cancelled before launch") { return false; }
  }
  try { runPipelineSync(stages, 4, { timeoutMillis: 0 }); return false; } catch (message) {
    return message === "subprocess.runPipelineSync: pipeline timed out" && !fs.existsSync(unexpected);
  }
}

function cancelStage(token) {
  cancel(token, "cancelled during stage one");
}

function cancelActive(executable) {
  const token = createCancellationToken();
  const task = spawnPipeline([
    { executable, args: ["gate"] }, { executable, args: ["unexpected"] }
  ], 4, { cancellationToken: token, timeoutMillis: 4000 });
  if (!waitFor(started)) { return false; }
  setTimeout(cancelStage, 15, [token]);
  try { waitSync(task); return false; } catch (message) {
    fs.removeSync(started);
    return message === "cancelled during stage one" && !fs.existsSync(unexpected);
  }
}

function lateCancellation(executable) {
  const token = createCancellationToken();
  const task = spawnPipeline([{ executable, args: ["budget first"] }], 4, {
    timeoutMillis: 100, cancellationToken: token
  });
  sleep(180);
  cancel(token, "late cancellation");
  try { waitSync(task); return false; } catch (message) {
    return message === "subprocess.spawnPipeline: pipeline timed out";
  }
}

function sharedDeadline(executable) {
  try {
    runPipelineSync([
      { executable, args: ["budget first"] },
      { executable, args: ["budget second"] },
      { executable, args: ["unexpected"] }
    ], 4, { timeoutMillis: 2600 });
    return false;
  } catch (message) {
    const reachedSecond = fs.existsSync(secondStarted);
    if (reachedSecond) { fs.removeSync(secondStarted); }
    return message === "subprocess.runPipelineSync: pipeline timed out"
      && reachedSecond && !fs.existsSync(unexpected);
  }
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (executable !== "") { return budgetChild(arg); }
    executable = arg;
  }
  if (fs.existsSync(started) || fs.existsSync(secondStarted) || fs.existsSync(unexpected)) { return 1; }
  if (!preflight(executable)) { return 2; }
  if (!cancelActive(executable)) { return 3; }
  if (!sharedDeadline(executable)) { return 4; }
  if (!lateCancellation(executable)) { return 5; }
  print(42);
  return 42;
}
