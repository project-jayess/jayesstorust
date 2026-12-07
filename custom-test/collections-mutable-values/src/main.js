import * as array from "jayess:array";
import * as map from "jayess:collections/map";
import * as object from "jayess:object";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const labels = object.mutable({ name: "before" });
  const numbers = array.mutable([19]);
  const registry = map.fromEntries([[labels, numbers], [numbers, labels]]);
  const savedLabels = map.get(registry, numbers);
  const savedNumbers = map.get(registry, labels);
  if (!object.isStringDictionary(savedLabels) || savedLabels !== labels) { return 1; }
  if (!array.isArray(savedNumbers) || savedNumbers !== numbers) { return 2; }

  object.set(savedLabels, "name", "after");
  array.push(savedNumbers, 23);
  if (object.get(labels, "name") !== "after" || array.length(numbers) !== 2) { return 3; }
  const separate = array.mutable([19, 23]);
  const members = set.fromValues([numbers, savedNumbers, labels, savedLabels, separate]);
  if (set.size(members) !== 3 || map.has(registry, separate) || !set.deleteValue(members, savedLabels)) { return 4; }
  const result = (array.get(numbers, 0) ?? 0) + (array.get(numbers, 1) ?? 0);
  print(result);
  return result;
}
