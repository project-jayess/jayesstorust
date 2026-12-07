import * as array from "jayess:array";
import * as json from "jayess:json";
import * as map from "jayess:collections/map";
import * as object from "jayess:object";
import * as set from "jayess:collections/set";
import * as schema from "jayess:validate";
import { print } from "jayess:console";

function main() {
  const rule = schema.number();
  const rules = object.mutable({ score: rule, pending: null });
  const data = json.parse("42");
  const input = array.mutable([data, null]);
  const snapshot = array.snapshot(input);
  const distinct = array.snapshot(input);
  const registry = map.fromEntries([[snapshot, rules], [rules, snapshot]]);
  const storedRules = map.get(registry, snapshot);
  const storedItems = map.get(registry, rules);
  if (!object.isDictionary(storedRules, rules) || storedRules !== rules) { return 1; }
  if (!array.isSequence(storedItems, snapshot) || storedItems !== snapshot || map.has(registry, distinct)) { return 2; }

  object.set(storedRules, "pending", rule);
  const selected = object.get(rules, "pending");
  if (selected === null || selected !== rule) { return 3; }
  array.push(input, json.parse("0"));
  const members = set.fromValues([storedRules, rules, storedItems, snapshot, distinct]);
  if (set.size(members) !== 3 || !set.has(members, distinct)) { return 4; }

  var count = 0;
  for (const item of storedItems) {
    if (item !== null && (item !== data || json.stringify(item) !== "42")) { return 5; }
    count++;
  }
  if (count !== 2) { return 6; }
  const score = schema.assertValid(selected, 42);
  print(score);
  return score;
}
