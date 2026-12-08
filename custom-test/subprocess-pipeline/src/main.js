import { slice } from "jayess:array";
import { waitSync } from "jayess:async";
import { equals, fromArray } from "jayess:bytes";
import { print } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import { runPipelineSync, spawnPipeline } from "jayess:subprocess";
import { child, release, started, unexpected, waitFor } from "./child.js";

function background(executable, expected) {
  const args = ["append"];
  const task = spawnPipeline([{ executable, args: ["gate"] }, { args, executable }], 4);
  if (!waitFor(started)) { return false; }
  args[0] = "fail";
  fs.writeTextSync(release, "ready");
  const value = waitSync(task);
  fs.removeSync(started);
  fs.removeSync(release);
  return equals(value, expected);
}

function failures(executable) {
  try {
    waitSync(spawnPipeline([
      { executable, args: ["sample"] }, { executable, args: ["fail"] }, { executable, args: ["unexpected"] }
    ], 4));
    return false;
  } catch (message) {
    if (message !== "subprocess.spawnPipeline: stage 2 exited with exit code 7: �") { return false; }
  }
  for (const channel of ["stdout", "stderr"]) {
    try {
      runPipelineSync([{ executable, args: [`excess ${channel}`] }, { executable, args: ["unexpected"] }], 4);
      return false;
    } catch (message) {
      if (message !== `subprocess.runPipelineSync: stage 1: ${channel} byte limit exceeded`) { return false; }
    }
  }
  return !fs.existsSync(unexpected);
}

function limits(executable) {
  const stages = [{ executable, args: ["unexpected"] }];
  try { runPipelineSync(stages, -1); return false; } catch (message) {
    if (message !== "subprocess.runPipelineSync: expected a nonnegative whole byte limit in range") { return false; }
  }
  try { spawnPipeline(slice(stages, 0, 0), 4); return false; } catch (message) {
    return message === "subprocess.spawnPipeline: expected at least one stage" && !fs.existsSync(unexpected);
  }
}

function abandon(executable) {
  const task = spawnPipeline([{ executable, args: ["blocked"] }], 4);
  return waitFor(started);
}

function probeDrop(executable) {
  if (!abandon(executable)) { return 1; }
  fs.writeTextSync("pipeline-dropped.flag", "ready");
  if (!waitFor(release, 4000)) { return 2; }
  return 42;
}

function main() {
  var executable = "";
  for (const argument of argv()) {
    if (executable !== "") {
      if (argument === "--probe-drop") { return probeDrop(executable); }
      return child(argument);
    }
    executable = argument;
  }
  if (fs.existsSync(started) || fs.existsSync(release) || fs.existsSync(unexpected)) { return 1; }
  const expected = fromArray([255, 0, 19, 23]);
  const stages = [{ executable, args: ["sample"] }, { args: ["append"], executable }];
  if (!equals(runPipelineSync(slice(stages, 0, 2), 4), expected)) { return 2; }
  if (!background(executable, expected)) { return 3; }
  if (!failures(executable)) { return 4; }
  if (!limits(executable)) { return 5; }
  print(42);
  return 42;
}
