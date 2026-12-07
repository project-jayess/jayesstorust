import { scalar, fixed, sequence } from "rust:char-probe";
import { print } from "jayess:console";

function rejects(text) {
  try { scalar(text); return false; } catch (message) {
    return message === "Rust char argument requires exactly one Unicode scalar value";
  }
}

function main() {
  if (scalar("😀") !== "😀" || scalar(null) !== null) { return 1; }
  if (!rejects("") || !rejects("é") || !rejects("ab")) { return 2; }
  const [first, second] = fixed(["é", "終"]);
  if (first !== "é" || second !== "終") { return 3; }
  var count = 0;
  for (const item of sequence([first, null, "😀"])) {
    if (item !== (count === 0 ? "é" : count === 1 ? null : "😀")) { return 4; }
    count = count + 1;
  }
  if (count !== 3) { return 5; }
  print(42);
  return 42;
}
