import { fromUtf8, length } from "jayess:bytes";
import { print } from "jayess:console";
import { split, trim } from "jayess:string";

function secondLabel(...labels) {
  return trim(labels[1]);
}

function choose(label) {
  return label("first", " second ", "third");
}

function main() {
  const second = secondLabel;
  if (second("", " second ") !== "second" || choose(second) !== "second") { return 1; }

  const title = (...labels) => trim(labels[0] ?? "untitled");
  if (title() !== "untitled" || title(...split(" Jayess |beta", "|")) !== "Jayess") { return 2; }

  const size = (...chunks) => length(chunks[0]);
  const result = 40 + size(fromUtf8("é"), fromUtf8(""));
  print(result);
  return result;
}
