import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as process from "jayess:subprocess";
import * as stream from "jayess:stream";
import { argv } from "jayess:process";
import { toUtf8 } from "jayess:bytes";
import { print, write } from "jayess:console";

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { write("42"); return 0; }
    if (executable === "") { executable = arg; }
  }
  const child = process.spawn(executable, ["--child"], { timeoutMillis: 5000 });
  const reader = process.stdout(child);
  const separate = process.stdout(child);
  const registry = map.fromEntries([[child, reader], [reader, child]]);
  const savedChild = map.get(registry, reader);
  const savedReader = map.get(registry, child);
  if (!process.isProcessHandle(savedChild) || savedChild !== child) { return 1; }
  if (!stream.isSubprocessReader(savedReader) || savedReader !== reader) { return 2; }
  const readers = set.fromValues([reader, savedReader, separate]);
  if (set.size(readers) !== 2 || map.has(registry, separate)) { return 3; }

  const completed = process.join(savedChild);
  if (completed.exitCode !== 0 || completed.stdout !== "42") { return 4; }
  if (toUtf8(stream.readChunkSync(savedReader, 1)) !== "4") { return 5; }
  if (toUtf8(stream.readChunkSync(reader, 1)) !== "2") { return 6; }
  if (toUtf8(stream.readChunkSync(separate, 2)) !== "42") { return 7; }
  print(42);
  return 42;
}
