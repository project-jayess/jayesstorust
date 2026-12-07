import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const original = bytes.fromUtf8("rust");
  const prefix = bytes.slice(original, -10, 2);
  const suffix = bytes.slice(original, 2);
  const combined = bytes.concat(prefix, suffix);
  if (!bytes.startsWith(combined, prefix) || !bytes.endsWith(combined, suffix)) { return 1; }
  if (bytes.compare(prefix, suffix) !== -1 || bytes.compare(suffix, prefix) !== 1) { return 2; }
  if (bytes.compare(combined, original) !== 0 || combined === original) { return 3; }
  if (bytes.length(bytes.slice(original, 20, 1)) !== 0) { return 4; }
  const alias = bytes.fill(original, 42);
  if (alias !== original || bytes.get(original, 0) !== 42 || bytes.toUtf8(combined) !== "rust") { return 5; }
  try {
    bytes.fill(original, 256);
    return 6;
  } catch (message) {
    if (message === "" || bytes.get(original, 0) !== 42) { return 7; }
  }
  print(bytes.get(original, 0));
  return 42;
}
