import { bump, copy_into, owned, pinned, resize } from "rust:buffers";
import { fromArray, fromUtf8, get, isBytes, length, set, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { includes } from "jayess:string";

function main() {
  const first = fromArray([17]);
  const alias = first;
  const copied = bump(first);
  if (copied === first || get(alias, 0) !== 18 || !isBytes(copied)) { return 1; }
  try {
    pinned(alias);
    return 2;
  } catch (reason) {
    if (!includes(reason, "requires 2 bytes")) { return 3; }
  }
  resize(first);
  const fixed = pinned(alias);
  if (get(first, 0) !== 19 || length(first) !== 2 || pinned(null) !== null) { return 4; }
  try {
    copy_into(first, alias);
    return 5;
  } catch (reason) {
    if (!includes(reason, "Conflicting byte buffer borrow")) { return 6; }
  }
  set(fixed, 0, 0);
  copy_into(copied, first);
  if (get(copied, 0) !== 19 || get(first, 0) !== 19 || toUtf8(fromUtf8("café")) !== "café") { return 7; }
  const result = owned(first);
  if (result === alias) { return 8; }
  const total = get(result, 0) + get(result, 1);
  print(total);
  return total;
}
