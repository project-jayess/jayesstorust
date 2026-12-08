import { join as joinLines } from "jayess:array";
import { waitSync } from "jayess:async";
import { get } from "jayess:bytes";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, spawn, stdout } from "jayess:subprocess";
import { sleep } from "jayess:thread";

function prefixes(path) {
  fs.writeTextSync(path, "é🙂tail");
  const reader = stream.openReadSync(path);
  const pending = stream.readText(reader, 4);
  const first = stream.readTextSync(reader, 2);
  const second = waitSync(pending);
  const last = stream.readTextSync(reader, 32);
  const eof = stream.readTextSync(reader, 1);
  stream.closeSync(reader);
  return first === "é" && second === "🙂" && last === "tail" && eof === "";
}

function invalidPrefix(path) {
  fs.writeTextSync(path, "éx");
  const reader = stream.openReadSync(path);
  const empty = stream.readTextSync(reader, 0);
  var error = "";
  try { stream.readTextSync(reader, 1); } catch (message) { error = message; }
  const next = get(stream.readChunkSync(reader, 1), 0);
  const last = stream.readTextSync(reader, 1);
  stream.closeSync(reader);
  return empty === "" && error === "stream.readTextSync: invalid UTF-8" && next === 169 && last === "x";
}

function boundedLines(path) {
  fs.writeTextSync(path, "é\r\n\nΩ\rstop\n");
  const reader = stream.openReadSync(path);
  const lines = stream.readLinesSync(reader, 13);
  stream.closeSync(reader);
  if (joinLines(lines, "|") !== "é||Ω\rstop") { return false; }

  fs.writeTextSync(path, "ABCD");
  const limited = stream.openReadSync(path);
  var error = "";
  try { stream.readLinesSync(limited, 2); } catch (message) { error = message; }
  const last = stream.readTextSync(limited, 1);
  stream.closeSync(limited);
  return error === "stream.readLinesSync: byte limit exceeded" && last === "D";
}

function childOutput(release) {
  write("é");
  while (!fs.existsSync(release)) { sleep(5); }
  write("19\r\n23\n");
  return 0;
}

function childLines(executable, release) {
  const child = spawn(executable, ["--child"], { timeoutMillis: 5000 });
  const reader = stdout(child);
  const prefix = waitSync(stream.readText(reader, 2));
  fs.writeTextSync(release, "ready");
  const lines = waitSync(stream.readLines(reader, 7));
  const result = join(child);
  fs.removeSync(release);
  return prefix === "é" && joinLines(lines, "|") === "19|23" && result.exitCode === 0 && !result.killed;
}

function main() {
  const release = "jayess-stream-read-text-release.flag";
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { return childOutput(release); }
    if (executable === "") { executable = arg; }
  }
  const input = "jayess-stream-read-text-input.txt";
  if (fs.existsSync(input) || fs.existsSync(release)) { return 1; }
  if (!prefixes(input) || !invalidPrefix(input) || !boundedLines(input)) { return 2; }
  fs.removeSync(input);
  if (!childLines(executable, release)) { return 3; }
  print(42);
  return 42;
}
