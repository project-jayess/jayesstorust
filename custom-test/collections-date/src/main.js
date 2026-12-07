import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as date from "jayess:date";
import { print } from "jayess:console";

function main() {
  const instant = date.fromUnixMillis(-1);
  const equivalent = date.parseIso("1969-12-31T23:59:59.999Z");
  if (equivalent === null || equivalent === instant) { return 1; }
  const registry = map.fromEntries([[instant, "before"], ["instant", instant]]);
  const saved = map.get(registry, "instant");
  if (!date.isDate(saved) || saved !== instant || map.has(registry, equivalent)) { return 2; }
  if (date.toIsoString(saved) !== "1969-12-31T23:59:59.999Z" || map.get(registry, saved) !== "before") { return 3; }
  const members = set.fromValues([saved, instant, equivalent]);
  if (set.size(members) !== 2 || !set.deleteValue(members, saved) || !set.has(members, equivalent)) { return 4; }
  const score = date.toUnixMillis(date.addMillis(saved, 43));
  print(score);
  return score;
}
