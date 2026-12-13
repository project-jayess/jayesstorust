import "./warmup.js";
import calculate, { total as current, increase } from "./facade.js";
import * as scores from "./facade.js";
import { print } from "jayess:console";

function main() {
  if (current !== 20 || scores.total !== 20) { return 1; }
  increase(19);
  if (current !== 39 || scores.total !== 39) { return 1; }
  const result = calculate(scores.total, scores.points + 1);
  print(result);
  return result;
}
