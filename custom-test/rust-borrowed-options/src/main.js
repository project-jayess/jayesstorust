import { cached, echo_text, inspect, swap } from "rust:borrowed-options";
import { print } from "jayess:console";

function main() {
  if (echo_text(null) !== null || echo_text("ready") !== "ready") { return 1; }
  const [missingCode, missing] = inspect(null);
  const [emptyCode, empty] = inspect([null]);
  const [score, present] = inspect([42]);
  if (missingCode !== 0 || missing !== null || emptyCode !== 1) { return 2; }
  if (empty === null || empty[0] !== null || present === null || present[0] !== 42) { return 3; }

  const original = ["original"];
  const [first, second] = swap([original, [null]]);
  if (first === null || first[0] !== null || second === null || second[0] !== "original") { return 4; }
  second[0] = "local";
  if (original[0] !== "original") { return 5; }

  const saved = cached();
  if (saved === null || saved[0] !== "cached") { return 6; }
  saved[0] = "local";
  const fresh = cached();
  if (fresh === null || fresh[0] !== "cached") { return 7; }
  print(score);
  return score;
}
