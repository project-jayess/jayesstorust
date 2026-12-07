import { print } from "jayess:console";
import { fromUtf8, length } from "jayess:bytes";

function score({ base }, total = base, adjusted = total) {
  return adjusted;
}

function main() {
  const run = score;
  const measure = (text = "é", copy = text) => length(fromUtf8(copy));
  if (measure(null, null) !== 2 || measure("cat", null) !== 3 || measure(null, "a") !== 1) { return 1; }
  if (run({ base: 19 }, 23, null) !== 23 || run({ base: 19 }, null, 22) !== 22) { return 2; }
  const result = run({ base: 42 }, null, null);
  print(result);
  return result;
}
