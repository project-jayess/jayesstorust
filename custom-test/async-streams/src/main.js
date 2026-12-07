import * as stream from "jayess:stream";
import { waitSync } from "jayess:async";
import { fromArray, get, length } from "jayess:bytes";
import { error, print } from "jayess:console";
import { existsSync, removeSync } from "jayess:fs";
import { argv } from "jayess:process";
import { join, spawn, stderr, stdout } from "jayess:subprocess";

async function verify(executable) {
  const path = "jayess-async-stream.bin";
  const opening = stream.openWrite(path);
  if (existsSync(path)) { return 1; }
  const writer = await opening;
  await stream.writeChunk(writer, fromArray([42]));
  const child = spawn(executable, ["--child"], { timeoutMillis: 5000 });
  if (get(await stream.readChunk(stderr(child), 1), 0) !== 52) { return 7; }
  await stream.pipe(stdout(child), writer, 2);
  await stream.close(writer);
  const result = join(child);
  if (result.stdout !== "42\n" || result.killed) { return 2; }
  const reader = await stream.openRead(path);
  const pending = stream.readChunk(reader, 1);
  const first = await stream.readChunk(reader, 1);
  if (get(first, 0) !== 42 || get(await pending, 0) !== 52) { return 3; }
  if (length(await stream.readChunk(reader, 8)) !== 2) { return 4; }
  if (length(await stream.readChunk(reader, 8)) !== 0) { return 5; }
  await stream.close(reader);
  try { await stream.readChunk(reader, 1); return 6; } catch (message) {}
  removeSync(path);
  print(42);
  return 42;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { error("42"); print(42); return 0; }
    if (executable === "") { executable = arg; }
  }
  return waitSync(verify(executable));
}
