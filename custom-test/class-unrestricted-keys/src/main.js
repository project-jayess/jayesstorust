import { addKey, definitionOrder, pointsKey, Score, totalKey } from "./base.js";
import { Derived } from "./derived.js";
import { checkFields } from "./object-checks.js";
import { print } from "jayess:console";

function main() {
  const first = new Derived();
  const second = new Derived();
  if (definitionOrder() !== 123 || !checkFields(first)) { return 1; }

  const add = first[addKey];
  if (add?.(23) !== 42 || second.viaSuper(addKey, 23) !== 42) { return 2; }
  first[pointsKey] = 20;
  if (first[addKey](22) !== 42 || second[pointsKey] !== 19 || first["unused"] !== null) { return 3; }

  Derived[totalKey] = Derived["score-offset"](39);
  const result = Score[totalKey] ?? 0;
  if (result !== Derived.viaSuper("score-double", 21)) { return 4; }
  print(result);
  return result;
}
