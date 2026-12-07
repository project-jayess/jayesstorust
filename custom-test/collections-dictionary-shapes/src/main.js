import * as map from "jayess:collections/map";
import * as object from "jayess:object";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function numericExample(state) {
  state.count = state.count + 1;
  return object.mutable({ anotherKey: 0 });
}

function main() {
  const numbers = object.mutable({ score: 19 });
  const flags = object.mutable({ ready: false });
  const index = map.fromEntries([[flags, numbers], [numbers, flags]]);
  const storedNumbers = map.get(index, flags);
  const storedFlags = map.get(index, numbers);
  const state = { count: 0 };
  if (!object.isDictionary(storedNumbers, numericExample(state)) || storedNumbers !== numbers || state.count !== 1) { return 1; }
  if (!object.isDictionary(storedFlags, flags) || object.isDictionary(storedFlags, numbers)) { return 2; }
  object.set(storedNumbers, "score", 42);
  object.set(storedFlags, "ready", true);
  const members = set.fromValues([storedNumbers, numbers, storedFlags, flags]);
  const score = object.get(numbers, "score");
  if (set.size(members) !== 2 || object.get(flags, "ready") !== true || score !== 42) { return 3; }
  print(score);
  return 42;
}
