import * as bytes from "jayess:bytes";
import { print } from "jayess:console";
import { closeSync, openReadSync, openWriteSync, readChunkSync, writeChunkSync } from "jayess:stream";
import { existsSync, removeSync, writeTextSync } from "jayess:fs";

function main() {
  const path = "jayess-stream-probe.bin";
  if (existsSync(path)) { return 5; }
  writeTextSync(path, "replace this entire file");
  const writer = openWriteSync(path);
  const writerAlias = writer;
  writeChunkSync(writer, bytes.fromArray([0, 255]));
  writeChunkSync(writerAlias, bytes.fromArray([42]));
  closeSync(writerAlias);
  try { writeChunkSync(writer, bytes.fromArray([1])); return 1; } catch (message) {}
  const reader = openReadSync(path);
  const readerAlias = reader;
  const prefix = readChunkSync(reader, 2);
  const suffix = readChunkSync(readerAlias, 8);
  if (!bytes.equals(prefix, bytes.fromArray([0, 255])) || bytes.get(suffix, 0) !== 42) { return 2; }
  if (bytes.length(readChunkSync(reader, 8)) !== 0) { return 3; }
  closeSync(reader);
  try { closeSync(readerAlias); return 4; } catch (message) {}
  removeSync(path);
  print(42);
  return 42;
}
