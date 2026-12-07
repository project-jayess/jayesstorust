import { choose } from "./defaults.js";
import { print } from "jayess:console";
import { length, fromUtf8 } from "jayess:bytes";

function main() {
  const label = false;
  const callback = choose;
  const adjust = (factor) => factor + 2;
  const score = (value = adjust(38), offset = length(fromUtf8("é"))) => value + offset;
  if (!callback(null, null) || callback("a", null) || label) { return 1; }
  const result = score(null, null);
  if (result !== 42 || score(10, null) !== 12) { return 2; }
  print(result);
  return result;
}
