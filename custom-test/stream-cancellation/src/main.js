import { cancel, createCancellationToken, waitSync } from "jayess:async";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, kill, spawn, stdout } from "jayess:subprocess";
import { join as joinWorker, sleep, spawn as spawnWorker } from "jayess:thread";

function stopAfterPrefix(token, path) {
  for (var attempt = 0; attempt < 400; attempt++) {
    if (fs.readTextSync(path) === "A") {
      sleep(25);
      cancel(token, "paused");
      return 42;
    }
    sleep(5);
  }
  cancel(token, "prefix missing");
  return 0;
}

function cancelledFile(input, output) {
  fs.writeTextSync(input, "é");
  const reader = stream.openReadSync(input);
  const writer = stream.openWriteSync(output);
  const token = createCancellationToken();
  cancel(token, "already cancelled");
  try { stream.pipeWithCancellationSync(reader, writer, 1, token); return false; } catch (message) {
    if (message !== "already cancelled" || fs.readTextSync(output) !== "") { return false; }
  }
  stream.pipeSync(reader, writer, 1);
  stream.closeSync(reader);
  stream.closeSync(writer);
  return fs.readTextSync(output) === "é";
}

function interruptedChild(executable, output, release) {
  const child = spawn(executable, ["--child"], { timeoutMillis: 5000 });
  const reader = stdout(child);
  const writer = stream.openWriteSync(output);
  const token = createCancellationToken();
  const worker = spawnWorker(stopAfterPrefix, [token, output]);
  var caught = "";
  try { waitSync(stream.pipeWithCancellation(reader, writer, 1, token)); } catch (message) { caught = message; }
  const workerResult = joinWorker(worker);
  if (caught !== "paused" || workerResult !== 42 || fs.readTextSync(output) !== "A") {
    kill(child);
    join(child);
    return false;
  }

  fs.writeTextSync(release, "ready");
  stream.pipeSync(reader, writer, 1);
  const result = join(child);
  stream.closeSync(writer);
  fs.removeSync(release);
  return result.exitCode === 0 && !result.killed && fs.readTextSync(output) === "AB";
}

function childOutput(release) {
  write("A");
  while (!fs.existsSync(release)) { sleep(5); }
  write("B");
  return 0;
}

function main() {
  const release = "jayess-stream-cancel-release.flag";
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { return childOutput(release); }
    if (executable === "") { executable = arg; }
  }
  const input = "jayess-stream-cancel-input.txt";
  const output = "jayess-stream-cancel-output.txt";
  if (fs.existsSync(input) || fs.existsSync(output) || fs.existsSync(release)) { return 1; }
  if (!cancelledFile(input, output)) { return 2; }
  if (!interruptedChild(executable, output, release)) { return 3; }
  fs.removeSync(input);
  fs.removeSync(output);
  print(42);
  return 42;
}
