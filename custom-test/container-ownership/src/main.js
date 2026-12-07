import * as array from "jayess:array";
import * as object from "jayess:object";
import { print } from "jayess:console";

function makeRecord() {
  return { score: 20 };
}

function main() {
  const source = makeRecord();
  const entries = array.mutable([source]);
  const lookup = object.mutable({ first: source });
  object.set(lookup, "second", source);
  source.score = 42;
  const retained = array.pop(entries);
  if (retained !== source || retained?.score !== 42) { return 1; }
  if (!object.remove(lookup, "first") || object.get(lookup, "second")?.score !== 42) { return 2; }
  const nested = array.mutable([[42]]);
  const child = array.pop(nested);
  if (child?.[0] !== 42) { return 3; }
  const numbers = array.mutable([42]);
  const group = object.mutable({ values: numbers });
  const groups = array.mutable([group]);
  object.set(group, "alias", numbers);
  const selected = array.pop(groups) ?? group;
  const found = object.get(selected, "alias") ?? numbers;
  if (found !== numbers || array.pop(found) !== 42 || array.length(numbers) !== 0) { return 4; }
  print(42);
  return 42;
}
