import { c_label, heads, label, path_text, scores } from "rust:unsized";
import { print } from "jayess:console";
import { includes } from "jayess:string";

function main() {
  if (label("café") !== "café" || path_text("résultat") !== "résultat" || c_label("ok") !== "ok") { return 1; }
  const score = scores([19, 23]);
  const result = heads([[score[0], 0], null, [score[1]]]);
  try {
    c_label("a\0b");
    return 2;
  } catch (reason) {
    if (!includes(reason, "cannot contain NUL bytes")) { return 3; }
  }
  const sum = result[0] + result[1];
  print(sum);
  return sum;
}
