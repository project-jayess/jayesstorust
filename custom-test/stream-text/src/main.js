import { waitSync } from "jayess:async";
import { fromArray, length } from "jayess:bytes";
import { print, write } from "jayess:console";
import * as fs from "jayess:fs";
import { argv } from "jayess:process";
import * as stream from "jayess:stream";
import { join, spawn, stdout } from "jayess:subprocess";

async function transfer(input, output, executable) {
  fs.writeTextSync(input, "xA🙂é\n");
  const reader = stream.openReadSync(input);
  const writer = stream.openWriteSync(output);
  const line = stream.writeLine(writer, "β");
  stream.writeTextSync(writer, "α");
  await line;
  stream.readChunkSync(reader, 1);
  const pipe = stream.pipeText(reader, writer, 1);
  await stream.writeText(writer, "file=");
  await pipe;
  const end = stream.readChunkSync(reader, 1);
  stream.closeSync(reader);

  stream.writeLineSync(writer, "child=");
  const child = spawn(executable, ["--child"]);
  stream.pipeTextSync(stdout(child), writer, 1);
  const exited = join(child);
  await stream.close(writer);
  return length(end) === 0 && exited.exitCode === 0 &&
    fs.readTextSync(output) === "αβ\nfile=A🙂é\nchild=\nΩ🙂";
}

function rejectsInvalidText(input, output, data, chunkSize) {
  fs.writeBytesSync(input, fromArray(data));
  const reader = stream.openReadSync(input);
  const writer = stream.openWriteSync(output);
  try {
    stream.pipeTextSync(reader, writer, chunkSize);
    return false;
  } catch (message) {
    return message === "stream.pipeTextSync: invalid UTF-8" && fs.readTextSync(output) === "A";
  } finally {
    stream.closeSync(reader);
    stream.closeSync(writer);
  }
}

function main() {
  var executable = "";
  for (const argument of argv()) {
    if (argument === "--child") { write("Ω🙂"); return 0; }
    if (executable === "") { executable = argument; }
  }
  const input = "jayess-stream-text-input.bin";
  const output = "jayess-stream-text-output.txt";
  if (fs.existsSync(input) || fs.existsSync(output)) { return 1; }
  if (!waitSync(transfer(input, output, executable))) { return 2; }
  if (!rejectsInvalidText(input, output, [65, 255, 66], 3)) { return 3; }
  if (!rejectsInvalidText(input, output, [65, 240, 159, 153], 2)) { return 4; }
  fs.removeSync(input);
  fs.removeSync(output);
  print(42);
  return 42;
}
