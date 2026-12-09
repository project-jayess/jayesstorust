import { checkAny } from "./any.js";
import { checkNested, checkRace } from "./race.js";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  if (!waitSync(checkRace())) { return 1; }
  if (!waitSync(checkNested())) { return 2; }
  if (!waitSync(checkAny())) { return 3; }
  print(42);
  return 42;
}
