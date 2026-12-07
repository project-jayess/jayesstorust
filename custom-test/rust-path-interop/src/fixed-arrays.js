import { borrowed_pair, owned_pairs, static_pair } from "rust:native-paths";
import { print } from "jayess:console";

function optionalPath(present, path) { return present ? path : null; }

function main() {
  const [first, second] = borrowed_pair([optionalPath(true, "./終"), optionalPath(false, "")]);
  if (first !== null || second !== "./終") { return 1; }
  const [emptyFirst, emptySecond] = borrowed_pair(null);
  if (emptyFirst !== null || emptySecond !== null) { return 2; }

  var count = 0;
  for (const [left, right] of owned_pairs([["é", "終"], ["終", "é"]])) {
    if (left !== (count === 0 ? "é" : "終") || right !== (count === 0 ? "終" : "é")) { return 3; }
    count++;
  }
  if (count !== 2) { return 4; }

  const [label, other] = static_pair();
  if (label !== "é" || other !== "終") { return 5; }
  print(42);
  return 42;
}
