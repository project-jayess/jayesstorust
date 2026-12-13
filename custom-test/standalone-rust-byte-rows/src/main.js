import { add_fixed, add_owned, adjust, exclusive, total } from "rust:buffers";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";
import { includes } from "jayess:string";

function main() {
  const first = fromArray([17, 0]);
  const second = fromArray([18, 0]);
  const short = fromArray([0]);

  try {
    adjust([first, short]);
    return 1;
  } catch (reason) {
    if (!includes(reason, "requires 2 bytes") || get(first, 0) !== 17) { return 2; }
  }
  try {
    add_fixed([first, first], 5);
    return 3;
  } catch (reason) {
    if (!includes(reason, "Conflicting byte buffer borrow") || get(first, 0) !== 17) { return 4; }
  }

  const copied = adjust([first, null, second]);
  if (copied[1] !== null || get(copied[0], 0) !== 18 || get(second, 0) !== 19) { return 5; }
  set(copied[0], 0, 0);
  add_fixed([first, second], 2);
  add_owned([first, second]);
  if (get(second, 0) !== 22) { return 6; }
  try {
    exclusive([second, second]);
    return 7;
  } catch (reason) {
    if (!includes(reason, "Conflicting byte buffer borrow")) { return 8; }
  }
  if (exclusive([first, second]) !== 43) { return 9; }
  const result = total([[first, first]]);
  print(result);
  return result;
}
