import { print } from "jayess:console";
import { total } from "./sum.js";

function key(skip) {
  if (skip) { throw "A null receiver evaluated its computed key"; }
  return "points";
}

function main() {
  const empty = null;
  const found = { score: { points: 12 } };
  print(total([empty?.[key(true)] ?? (0 || 10), found?.score?.[key(false)] ?? 0, (-2) ** 2 * 5]));
}
