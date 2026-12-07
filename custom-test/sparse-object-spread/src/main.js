import { print } from "jayess:console";

function without(key) {
  const source = { score: 42, note: null, extra: true };
  const { [key]: removed, ...rest } = source;
  return rest;
}

function main() {
  const withNull = { note: "fallback", ...without("extra") };
  const withoutNull = { note: "fallback", ...without("note") };
  if (withNull.note !== null || withoutNull.note !== "fallback") { return 1; }
  if (withNull.extra !== null || withoutNull.extra !== true) { return 2; }
  var keys = "";
  for (const key in withNull) { keys = `${keys}${key},`; }
  if (keys !== "note,score,") { return 3; }

  const fromComputed = { [false ? "before" : "after"]: { value: 19 } };
  const filled = { ...fromComputed, before: false };
  const shared = fromComputed.after;
  if (shared === null || filled.after !== shared || filled.before !== false) { return 4; }
  const dense = { ...without("note"), score: 19, note: null, extra: true };
  if (dense.score + shared.value !== 38) { return 5; }
  const score = withNull.score ?? 0;
  print(score);
  return score;
}
