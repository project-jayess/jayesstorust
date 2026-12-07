import { print } from "jayess:console";

function select(trace, enabled) {
  trace.steps = trace.steps * 10 + 1;
  return enabled;
}

function points(trace) {
  trace.steps = trace.steps * 10 + 2;
  return 23;
}

function build(trace, enabled) {
  return {
    ...{ score: 7, other: false },
    [select(trace, enabled) ? "bonus" : "other"]: points(trace),
    ["score"]: 19,
    ["present"]: null,
  };
}

function main() {
  const trace = { steps: 0 };
  const yes = build(trace, true);
  const no = build(trace, false);
  if (yes.other !== false || no.other !== 23 || no.bonus !== null) { return 1; }
  if (trace.steps !== 1212 || no.score !== 19) { return 2; }
  var keys = "";
  for (const key in no) { keys = `${keys}${key},`; }
  if (keys !== "score,other,present,") { return 3; }
  const fixed = { [select(trace, true) ? "x" : "x"]: "old", x: 42 };
  if (fixed.x !== 42 || trace.steps !== 12121) { return 4; }
  const score = (yes.score ?? 0) + (yes.bonus ?? 0);
  print(score);
  return score;
}
