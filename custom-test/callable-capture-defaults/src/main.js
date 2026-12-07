import { fromUtf8, length } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  var label = "é";
  const config = { offset: 40 };
  const measure = (text = label, offset = config.offset) => length(fromUtf8(text)) + offset;
  if (measure(null, null) !== 42 || measure("a", 10) !== 11) { return 1; }
  label = "cat";
  if (measure(null, null) !== 43) { return 2; }
  const result = measure?.(null, 39);
  print(result);
  return result;
}
