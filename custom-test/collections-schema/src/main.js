import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as schema from "jayess:validate";
import { print } from "jayess:console";

function main() {
  const scoreRule = schema.number();
  const equivalentRule = schema.number();
  const shape = schema.objectOf({ score: scoreRule });
  const rules = map.fromEntries([[scoreRule, "number"], ["result", shape]]);
  const saved = map.get(rules, "result");
  if (!schema.isSchema(saved) || saved !== shape || map.has(rules, equivalentRule)) { return 1; }
  if (map.get(rules, scoreRule) !== "number" || schema.isSchema(map.get(rules, scoreRule))) { return 2; }

  const members = set.fromValues([shape, saved, scoreRule, equivalentRule]);
  if (set.size(members) !== 3 || !set.deleteValue(members, saved) || set.has(members, shape)) { return 3; }
  const checked = schema.assertValid(saved, { score: 42 });
  print(checked.score);
  return checked.score;
}
