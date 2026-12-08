import { slice } from "jayess:array";
import { waitSync } from "jayess:async";
import * as bytes from "jayess:bytes";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, spawn, stdout } from "jayess:subprocess";

async function fanOut(input, left, right) {
  fs.writeBytesSync(input, bytes.fromArray([7, 19, 255]));
  const reader = stream.openReadSync(input);
  const first = stream.openWriteSync(left);
  const second = stream.openWriteSync(right);
  const task = stream.tee(reader, first, second, 1);
  const leading = stream.readChunkSync(reader, 1);
  stream.writeTextSync(first, "L");
  stream.writeTextSync(second, "R");
  await task;
  stream.closeSync(reader);
  stream.closeSync(second);

  const unread = stream.openReadSync(input);
  try { stream.teeSync(unread, first, second, 1); return false; } catch (message) {
    if (message !== "stream.teeSync: destination stream is closed") { return false; }
  }
  const untouched = stream.readChunkSync(unread, 1);
  stream.closeSync(unread);
  stream.closeSync(first);
  return bytes.get(leading, 0) === 7 && bytes.get(untouched, 0) === 7 &&
    bytes.equals(fs.readBytesSync(left), bytes.fromArray([76, 19, 255])) &&
    bytes.equals(fs.readBytesSync(right), bytes.fromArray([82, 19, 255]));
}

async function batches(input, middle, output, executable) {
  fs.writeTextSync(input, "19");
  const source = stream.openReadSync(input);
  const bridge = stream.openWriteSync(middle);
  const relay = stream.openReadSync(middle);
  const destination = stream.openWriteSync(output);
  const first = { read: source, write: bridge };
  const pending = stream.pipeAll([first, { write: destination, read: relay }], 1);
  first.write = destination;
  await pending;

  const child = spawn(executable, ["--child"]);
  const remaining = slice([{ write: destination, read: stdout(child) }, { read: source, write: destination }], 0);
  stream.pipeAllSync(remaining, 2);
  const completion = join(child);
  stream.closeSync(source);
  stream.closeSync(bridge);
  stream.closeSync(relay);
  stream.closeSync(destination);
  return completion.exitCode === 0 && fs.readTextSync(middle) === "19" && fs.readTextSync(output) === "1923";
}

function main() {
  var executable = "";
  for (const argument of argv()) {
    if (argument === "--child") { write("23"); return 0; }
    if (executable === "") { executable = argument; }
  }
  const input = "jayess-pipe-batch-input.bin";
  const left = "jayess-pipe-batch-left.bin";
  const right = "jayess-pipe-batch-right.bin";
  if (fs.existsSync(input) || fs.existsSync(left) || fs.existsSync(right)) { return 1; }
  if (!waitSync(fanOut(input, left, right))) { return 2; }
  if (!waitSync(batches(input, left, right, executable))) { return 3; }
  fs.removeSync(input);
  fs.removeSync(left);
  fs.removeSync(right);
  print(42);
  return 42;
}
