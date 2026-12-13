import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { forward, load } from "./factory.js";

const baseline = forward();

async function calculate() {
  const score = await load();
  score.points = baseline.points + 22;
  return score.points;
}

function main() {
  const result = waitSync(calculate());
  print(result);
  return result;
}
