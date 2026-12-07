import * as buffer from "jayess:buffer";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const value = buffer.create(4);
  const backing = buffer.toBytes(value);
  if (buffer.length(value) !== 4 || !bytes.equals(backing, bytes.fromArray([0, 0, 0, 0]))) { return 1; }
  const alias = buffer.fromBytes(backing);
  const written = buffer.write(alias, 1, bytes.fromArray([41, 42]));
  const copy = buffer.read(written, 1, 2);
  bytes.set(backing, 1, 99);
  if (bytes.get(written, 1) !== 99 || !bytes.equals(copy, bytes.fromArray([41, 42]))) { return 2; }
  buffer.write(alias, 0, backing);
  if (bytes.length(buffer.read(alias, 4, 0)) !== 0 || bytes.length(buffer.concat([])) !== 0) { return 3; }
  const joined = buffer.concat([copy, buffer.read(alias, 2, 1), copy]);
  if (!bytes.equals(joined, bytes.fromArray([41, 42, 42, 41, 42]))) { return 4; }
  try { buffer.write(alias, 1, backing); return 5; } catch (message) {}
  try { buffer.read(alias, 3, 2); return 6; } catch (message) {}
  try { buffer.create(-1); return 7; } catch (message) {}
  if (!bytes.equals(backing, bytes.fromArray([0, 99, 42, 0]))) { return 8; }
  print(42);
  return 42;
}
