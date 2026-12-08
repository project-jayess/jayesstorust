import { print } from "jayess:console";

function tally(depth) {
  var { status, detail } = { status: false, detail: "base" };
  if (depth > 0) {
    ({ score: status, status: detail } = previousTally(depth));
  }
  return { status, detail, score: 42 };
}

function previousTally(depth) {
  return tally(depth - 1);
}

function main() {
  const base = tally(0);
  const next = tally(1);
  const final = tally(2);
  if (base.status !== false || base.detail !== "base") { return 1; }
  if (next.status !== 42 || next.detail !== false || final.detail !== 42) { return 2; }
  print(final.score);
  return final.score;
}
