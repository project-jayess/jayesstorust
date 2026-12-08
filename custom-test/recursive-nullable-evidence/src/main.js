import { print } from "jayess:console";

function tally(depth, addScore) {
  if (depth === 0) { return null; }
  if (depth < 0) { return { label: "fallback", done: true }; }
  const previous = tally(depth - 1, !addScore);
  if (addScore) { return { score: 42, label: previous?.label }; }
  return { score: previous?.score, label: "ready" };
}

function key(state) {
  state.lookups = state.lookups + 1;
  return "score";
}

function main() {
  const absent = tally(0, true);
  const fallback = tally(-1, true);
  if (fallback === null || fallback.label !== "fallback" || fallback?.score !== null) { return 1; }
  const state = { lookups: 0 };
  if (absent?.[key(state)] !== null || state.lookups !== 0) { return 2; }
  const first = tally(1, true);
  if (first?.label !== null || first?.score !== 42) { return 3; }
  const result = tally(2, false);
  if (result === null) { return 4; }
  if (result.label !== "ready" || result?.[key(state)] !== 42 || state.lookups !== 1) { return 5; }
  const score = result["score"] ?? 0;
  print(score);
  return score;
}
