import { fromUtf8, length } from "jayess:bytes";
import { print } from "jayess:console";

function textSize(text = "é") {
  return length(fromUtf8(text));
}

function main() {
  const size = textSize;
  const choose = (enabled = true) => enabled ? 40 : 0;
  const offset = (value = 2 * 3) => value;
  if (size("abc") !== 3 || choose(false) !== 0 || offset(null) !== 6) { return 1; }
  if (size?.(null) !== 2 || choose?.(null) !== 40) { return 2; }
  const result = size(null) + choose(null);
  print(result);
  return result;
}
