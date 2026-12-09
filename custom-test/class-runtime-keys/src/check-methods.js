import { InheritedScoring, Scoring } from "./methods.js";

var calls = 0;

function argument() {
  calls = calls + 1;
  return 18;
}

export function checkMethods() {
  const scoring = new InheritedScoring();
  const add = scoring.add;
  const inherited = scoring.method("add");
  if (add?.(18) !== 19 || inherited?.(18) !== 19 || scoring?.remove !== null) { return false; }
  if (scoring.call("add", 22) !== 23 || scoring.method("remove") !== null) { return false; }

  try { scoring.remove(argument()); return false; }
  catch (caught) { if (caught !== "Class member 'remove' is absent" || calls !== 1) { return false; } }

  const double = InheritedScoring.double;
  InheritedScoring.points = 23;
  try { InheritedScoring.other = argument(); return false; }
  catch (caught) { if (caught !== "Class member 'other' is absent" || calls !== 2) { return false; } }
  if (InheritedScoring.next(41) !== 42) { return false; }
  return Scoring.points === 23 && InheritedScoring.read("points") === 23 && InheritedScoring.read("other") === null &&
    double?.(21) === 42 && Scoring.halve === null && InheritedScoring.call("double", 21) === 42;
}
