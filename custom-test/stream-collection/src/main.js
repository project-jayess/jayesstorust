import { waitSync } from "jayess:async";
import * as bytes from "jayess:bytes";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, spawn, stdout } from "jayess:subprocess";

async function deferredFile(path) {
  fs.writeTextSync(path, "xé");
  const reader = stream.openReadSync(path);
  const pending = stream.collectText(reader, 2);
  const leading = stream.readChunkSync(reader, 1);
  const text = await pending;
  const empty = stream.collectBytesSync(reader, 0);
  stream.closeSync(reader);
  return bytes.get(leading, 0) === 120 && text === "é" && bytes.length(empty) === 0;
}

function limitedFile(path) {
  fs.writeTextSync(path, "éx");
  const reader = stream.openReadSync(path);
  try { stream.collectBytesSync(reader, -1); return false; } catch (message) {
    if (message !== "stream.collectBytesSync: expected a nonnegative whole byte limit in range") { return false; }
  }
  try { stream.collectTextSync(reader, 1); return false; } catch (message) {
    if (message !== "stream.collectTextSync: byte limit exceeded") { return false; }
  }
  const remaining = stream.readAllTextSync(reader);
  stream.closeSync(reader);
  return remaining === "x";
}

function binaryFile(path) {
  const original = bytes.fromArray([255, 0, 42]);
  fs.writeBytesSync(path, original);
  const reader = stream.openReadSync(path);
  try { stream.readAllTextSync(reader); return false; } catch (message) {
    if (message !== "stream.readAllTextSync: invalid UTF-8") { return false; }
  }
  stream.closeSync(reader);
  const binary = stream.openReadSync(path);
  const result = stream.readAllBytesSync(binary);
  stream.closeSync(binary);
  return bytes.equals(result, original);
}

function subprocessOutput(executable) {
  const child = spawn(executable, ["--child"]);
  const reader = stdout(child);
  const pending = stream.collectBytes(reader, 2);
  const leading = stream.readChunkSync(reader, 1);
  const result = waitSync(pending);
  const exited = join(child);
  const end = waitSync(stream.readAllBytes(reader));
  return bytes.get(leading, 0) === 120 && bytes.toUtf8(result) === "é" &&
    exited.exitCode === 0 && bytes.length(end) === 0;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { write("xé"); return 0; }
    if (executable === "") { executable = arg; }
  }
  const path = "jayess-stream-collection.bin";
  if (fs.existsSync(path)) { return 1; }
  if (!waitSync(deferredFile(path))) { return 2; }
  if (!limitedFile(path)) { return 3; }
  if (!binaryFile(path)) { return 4; }
  fs.removeSync(path);
  if (!subprocessOutput(executable)) { return 5; }
  print(42);
  return 42;
}
