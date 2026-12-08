import * as steps from "./steps.js";
import { advance as named } from "./steps.js";
import { print } from "jayess:console";

function byNamespace(depth) {
  const previous = depth > 0 ? byNamespace(depth - 1) : null;
  return steps.advance(previous?.score ?? 39);
}

function byName(depth) {
  const previous = depth > 0 ? byName(depth - 1) : null;
  return named(previous?.score ?? 39);
}

function byLocal(steps, depth) {
  const previous = depth > 0 ? byLocal(steps, depth - 1) : null;
  return steps.advance(previous?.score ?? 36);
}

function main() {
  const before = byNamespace(2);
  const beforeNamed = byName(2);
  if (before.label !== "first" || beforeNamed.label !== "first") { return 1; }
  steps.change();
  const result = byNamespace(2);
  const namedResult = byName(2);
  if (namedResult.label !== "ready" || result.label !== "ready" || result.score !== 42) { return 2; }
  const local = byLocal({ advance: (value) => ({ score: value + 2 }) }, 2);
  if (local.score !== 42) { return 3; }
  print(result.score);
  return result.score;
}
