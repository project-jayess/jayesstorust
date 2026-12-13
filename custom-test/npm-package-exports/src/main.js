import { score as base } from "@jayess-probe/scores";
import * as extra from "@jayess-probe/scores/features/nested/value.js";
import { score as exact } from "@jayess-probe/scores/features/pick.js";
import { score as preferred } from "@jayess-probe/scores/features/preferred/value.js";
import * as console from "jayess:console";

function localScore() {
  const extra = { score: 23 };
  return extra.score;
}

function main() {
  if (base() !== 19 || exact() !== 19 || preferred() !== 19) { return 1; }
  if (localScore() !== 23) { return 1; }
  const result = base() + extra.score();
  console.print(result);
  return result;
}
