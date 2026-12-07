import * as json from "jayess:json";
import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const first = json.parse("{\"score\":42}");
  const equalContent = json.parse("{\"score\":42}");
  const bag = set.fromValues([first, first, equalContent]);
  if (set.size(bag) !== 2 || set.has(bag, json.parse("{\"score\":42}"))) { return 1; }
  const onlyFirst = set.fromValues([first]);
  const rest = set.difference(bag, onlyFirst);
  if (set.size(rest) !== 1 || !set.has(rest, equalContent)) { return 2; }
  const items = map.fromEntries([[first, equalContent], [equalContent, 42]]);
  if (map.size(items) !== 2 || map.get(items, first) !== equalContent || map.get(items, equalContent) !== 42) { return 3; }
  const value = map.get(items, first);
  if (json.isJsonValue(value)) {
    if (json.stringify(value) !== "{\"score\":42}") { return 4; }
  } else { return 5; }
  map.deleteAll(items, [equalContent]);
  if (!map.has(items, first) || map.has(items, equalContent) || !set.deleteValue(bag, first)) { return 6; }
  print(42);
  return 42;
}
