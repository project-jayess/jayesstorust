import { get, length, toUtf8 } from "jayess:bytes";
import { error, print, write } from "jayess:console";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";
import { argv } from "jayess:process";
import { readChunkSync } from "jayess:stream";
import { join, spawn, stderr, stdout } from "jayess:subprocess";
import { sleep } from "jayess:thread";

function main() {
  var executable = "";
  const marker = "jayess-stream-probe.release";
  for (const arg of argv()) {
    if (arg === "--child") {
      write("é");
      while (!existsSync(marker)) { sleep(5); }
      write("!");
      error("done");
      return 0;
    }
    if (executable === "") { executable = arg; }
  }
  if (existsSync(marker)) { return 1; }
  const child = spawn(executable, ["--child"], { timeoutMillis: 5000 });
  const output = stdout(child);
  const replay = stdout(child);
  const errors = stderr(child);
  const alias = output;
  try { readChunkSync(output, 0); return 2; } catch (message) {}
  if (get(readChunkSync(output, 1), 0) !== 195) { return 3; }
  writeTextSync(marker, "release");
  const result = join(child);
  removeSync(marker);
  if (result.killed || result.stdout !== "é!" || result.stderr !== "done\n") { return 4; }
  if (get(readChunkSync(alias, 1), 0) !== 169 || toUtf8(readChunkSync(output, 4)) !== "!") { return 5; }
  if (length(readChunkSync(output, 4)) !== 0 || toUtf8(readChunkSync(replay, 8)) !== "é!") { return 6; }
  if (toUtf8(readChunkSync(errors, 8)) !== "done\n") { return 7; }
  try { stdout(child); return 8; } catch (message) {}
  print(42);
  return 42;
}
