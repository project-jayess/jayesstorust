import * as bytes from "jayess:bytes";
import * as fs from "jayess:fs";
import * as stream from "jayess:stream";
import { print, write } from "jayess:console";
import { argv } from "jayess:process";
import { spawn, stdout, join } from "jayess:subprocess";

function main() {
  var executable = "";
  for (const arg of argv()) {
    if (arg === "--child") { write("é"); return 0; }
    if (executable === "") { executable = arg; }
  }
  const input = "jayess-pipe-source.bin";
  const output = "jayess-pipe-output.bin";
  if (fs.existsSync(input) || fs.existsSync(output)) { return 1; }
  fs.writeBytesSync(input, bytes.fromArray([0, 255, 19, 23, 42]));
  const reader = stream.openReadSync(input);
  const writer = stream.openWriteSync(output);
  stream.readChunkSync(reader, 2);
  stream.writeChunkSync(writer, bytes.fromArray([128]));
  stream.pipeSync(reader, writer, 2);
  const end = stream.readChunkSync(reader, 1);
  if (bytes.length(end) !== 0) { return 2; }
  const child = spawn(executable, ["--child"]);
  stream.pipeSync(stdout(child), writer, 1);
  const completion = join(child);
  if (completion.stdout !== "é") { return 6; }
  stream.closeSync(writer);
  try { stream.pipeSync(reader, writer, 2); return 3; } catch (message) {
    if (message !== "stream.pipeSync: destination stream is closed") { return 4; }
  }
  stream.closeSync(reader);
  const result = fs.readBytesSync(output);
  fs.removeSync(input);
  fs.removeSync(output);
  if (!bytes.equals(result, bytes.fromArray([128, 19, 23, 42, 195, 169]))) { return 5; }
  print(42);
  return 42;
}
