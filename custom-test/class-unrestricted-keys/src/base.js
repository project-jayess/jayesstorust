import { argv } from "jayess:process";

var order = 0;

export function name(part) {
  return `score-${part}`;
}

function mark(digit, part) {
  order = order * 10 + digit;
  return name(part);
}

function pointsSuffix() {
  for (const arg of argv()) { return `points-${arg}`; }
  return "points";
}

export const pointsKey = name(pointsSuffix());
export const addKey = name("add");
export const totalKey = name("total");

export class Score {
  [pointsKey] = 19;
  initial = this["score-points"] ?? 0;
  static { mark(3, "block"); }

  [addKey](amount) { return (this[pointsKey] ?? 0) + amount; }
  static [totalKey] = 19;
  static [mark(1, "double")](amount) { return amount * 2; }
  static [mark(2, "offset")] = (amount) => amount + 3;
}

export function definitionOrder() {
  return order;
}
