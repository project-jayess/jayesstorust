import * as hash from "jayess:hash";
import { waitSync } from "jayess:async";
import { fromUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { removeSync, writeNewTextSync } from "jayess:fs";

function main() {
  const sha1 = "a9993e364706816aba3e25717850c26c9cd0d89d";
  const sha256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  const data = fromUtf8("abc");
  if (hash.sha1Text("abc") !== sha1 || hash.sha1Bytes(data) !== sha1) { return 1; }
  if (hash.sha256Text("abc") !== sha256 || hash.sha256Bytes(data) !== sha256) { return 2; }
  const path = "hash-values-input.txt";
  const pending = hash.sha256File(path);
  writeNewTextSync(path, "abc");
  try {
    if (hash.sha1FileSync(path) !== sha1 || waitSync(hash.sha1File(path)) !== sha1) { return 3; }
    if (hash.sha256FileSync(path) !== sha256 || waitSync(pending) !== sha256) { return 4; }
    if (hash.sha256TextFileSync(path) !== sha256 || waitSync(hash.sha256TextFile(path)) !== sha256) { return 5; }
  } finally {
    removeSync(path);
  }
  print(42);
  return 42;
}
