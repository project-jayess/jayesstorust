import { Score } from "./score.js";
import { map } from "jayess:array";
import { print } from "jayess:console";

function choose(replacement) {
  var selected = new Score();
  const add = selected.add;
  selected = replacement;
  return add;
}

function addIfPresent(score) {
  const add = score?.add;
  return add?.(1) ?? -1;
}

function main() {
  const replacement = new Score(0);
  const add = choose(replacement);
  const scaled = Score.scale;
  if (scaled !== Score.scale || add(null) !== 38) { return 1; }

  const labels = map(["score"], replacement.label);
  for (const label of labels) {
    if (label !== "score:0") { return 2; }
  }
  const maybe = true ? replacement : null;
  if (addIfPresent(maybe) !== 1 || addIfPresent(null) !== -1) { return 3; }
  const result = add(scaled(2));
  if (result !== 42) { return 4; }
  print(result);
  return result;
}
