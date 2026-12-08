import { Score } from "./score.js";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function main() {
  const original = new Score();
  const replacement = new Score(0);
  if (original.sum(replacement) !== 19) { return 1; }

  const updates = replacement.update(original, replacement);
  const step = next(updates);
  if (step.value !== "argument" || original.total !== 19) { return 2; }
  next(updates);
  const finished = completion(updates, 0);
  if (!finished.done || finished.value !== 42 || original.total !== 42 || replacement.total !== 0) { return 3; }

  const hidden = original["#total"];
  if (hidden !== null) { return 4; }
  print(original.total);
  return original.total;
}
