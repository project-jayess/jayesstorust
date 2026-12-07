import * as hash from "jayess:hash";
import { sha512 } from "jayess:crypto";
import { waitSync } from "jayess:async";
import { fromUtf8, length, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { readTextSync } from "jayess:fs";
import { closeSync, openReadSync, readChunkSync } from "jayess:stream";

function main() {
  if (hash.sha256Text("abc") !== "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad") { return 1; }
  if (hash.sha1Bytes(fromUtf8("abc")) !== "a9993e364706816aba3e25717850c26c9cd0d89d") { return 2; }
  if (length(sha512(fromUtf8("abc"))) !== 64) { return 3; }
  const path = "custom-test/hash/fixtures/input.txt";
  const expected = hash.sha256Text(readTextSync(path));
  if (hash.sha256TextFileSync(path) !== expected || waitSync(hash.sha256File(path)) !== expected) { return 4; }
  const file = openReadSync(path);
  try { waitSync(hash.streamSha256(file, 0)); return 5; } catch (message) {}
  if (waitSync(hash.streamSha256(file, 1)) !== expected || toUtf8(readChunkSync(file, 1)) !== "") { return 6; }
  closeSync(file);
  print(42);
  return 42;
}
