import { waitSync } from "jayess:async";
import * as bytes from "jayess:bytes";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { completion, next } from "jayess:iterator";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, spawn, stdout } from "jayess:subprocess";

function* retain(cursor) {
  try { return cursor; } finally { yield 1; }
}

function returnedCursor(cursor) {
  const handle = retain(cursor);
  const cleanup = next(handle);
  const end = next(handle);
  const result = completion(handle, cursor);
  return cleanup.value === 1 && end.done && result.value === cursor ? result.value : null;
}

function synchronous(path) {
  fs.writeBytesSync(path, bytes.fromArray([7, 19, 0, 23, 255, 9]));
  const reader = stream.openReadSync(path);
  try {
    stream.chunksSync(reader, 2, -1);
    return false;
  } catch (message) {
    if (message !== "stream.chunksSync: expected a nonnegative whole chunk count in range") { return false; }
  }
  const empty = next(stream.chunksSync(reader, 2, 0));
  if (!empty.done) { return false; }

  const cursor = returnedCursor(stream.chunksSync(reader, 2, 2));
  if (cursor === null) { return false; }
  const alias = cursor;
  const prefix = stream.readChunkSync(reader, 1);
  const first = next(cursor);
  const initial = first.value;
  if (bytes.get(prefix, 0) !== 7 || initial === null || !bytes.equals(initial, bytes.fromArray([19, 0]))) { return false; }
  var total = bytes.get(initial, 0);
  for (const chunk of alias) {
    if (!bytes.equals(chunk, bytes.fromArray([23, 255]))) { return false; }
    total = total + bytes.get(chunk, 0);
  }
  const done = next(cursor);
  const tail = stream.chunksSync(reader, 8, 3);
  const last = next(tail);
  const end = next(tail);
  stream.closeSync(reader);
  const remaining = last.value;
  return total === 42 && done.done && end.done && remaining !== null && bytes.equals(remaining, bytes.fromArray([9]));
}

async function taskChunks(executable) {
  const child = spawn(executable, ["--child"]);
  const reader = stdout(child);
  const capped = stream.chunks(reader, 1, 1);
  const held = next(capped);
  const cappedEnd = next(capped);
  if (held.done || !cappedEnd.done) { return false; }
  const tasks = returnedCursor(stream.chunks(reader, 1, 8));
  if (tasks === null) { return false; }
  const first = next(tasks);
  const second = next(tasks);
  const prefix = stream.readChunkSync(reader, 1);
  const early = first.value;
  const late = second.value;
  if (early === null || late === null || bytes.get(prefix, 0) !== 97) { return false; }
  if (bytes.get(await late, 0) !== 195 || bytes.get(await early, 0) !== 169) { return false; }

  const last = next(tasks);
  const queued = next(tasks);
  const eof = last.value;
  const extra = queued.value;
  if (eof === null || extra === null || bytes.length(await eof) !== 0) { return false; }
  const done = next(tasks);
  const result = join(child);
  return done.done && bytes.length(await extra) === 0 && result.exitCode === 0;
}

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { write("aé"); return 0; }
    if (executable === "") { executable = arg; }
  }
  const path = "jayess-stream-chunks.bin";
  if (fs.existsSync(path)) { return 1; }
  if (!synchronous(path)) { return 2; }
  fs.removeSync(path);
  if (!waitSync(taskChunks(executable))) { return 3; }
  print(42);
  return 42;
}
