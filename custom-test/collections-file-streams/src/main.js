import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as stream from "jayess:stream";
import { fromArray, get } from "jayess:bytes";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const path = "jayess-collection-streams.bin";
  if (existsSync(path)) { return 1; }
  const writer = stream.openWriteSync(path);
  const collection = map.fromEntries([[writer, writer]]);
  const savedWriter = map.get(collection, writer);
  if (!stream.isFileWriter(savedWriter)) { return 2; }
  stream.writeChunkSync(savedWriter, fromArray([19]));
  stream.writeChunkSync(writer, fromArray([23]));
  stream.closeSync(savedWriter);

  const reader = stream.openReadSync(path);
  const separate = stream.openReadSync(path);
  map.set(collection, writer, reader);
  const savedReader = map.get(collection, writer);
  if (!stream.isFileReader(savedReader)) { return 3; }
  const members = set.fromValues([writer, reader, savedReader, separate]);
  if (set.size(members) !== 3 || !set.has(members, savedReader)) { return 4; }
  if (savedReader !== reader || map.has(collection, separate)) { return 5; }
  const first = get(stream.readChunkSync(savedReader, 1), 0);
  const second = get(stream.readChunkSync(reader, 1), 0);
  stream.closeSync(savedReader);
  stream.closeSync(separate);
  removeSync(path);
  if (first !== 19 || second !== 23) { return 6; }
  print(first + second);
  return 42;
}
