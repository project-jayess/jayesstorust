import { trim } from "jayess:string";
import { length, fromUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function normalize(text) {
  return trim(text);
}

function main() {
  const clean = normalize;
  const size = (data) => length(data);
  const label = (text) => {
    if (false) {
      const text = 5;
      print(text * 2);
    }
    return trim(text);
  };
  if (clean("  native ") !== "native" || label(" probe ") !== "probe" || size(fromUtf8("é")) !== 2) { return 1; }
  print(42);
  return 42;
}
