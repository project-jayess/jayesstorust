import * as json from "jayess:json";
import { print } from "jayess:console";

function main() {
  const root = json.parse("{\"z\":false,\"a\":[42,\"é\\uD83D\\uDC08\",null],\"z\":true}");
  const values = json.get(root, "a");
  const flag = json.get(root, "z");
  if (values === null || flag === null || json.asBoolean(flag) !== true || json.kind(root) !== "object") { return 1; }
  const number = json.at(values, 0);
  const text = json.at(values, 1);
  const nothing = json.at(values, 2);
  if (number === null || text === null || nothing === null) { return 2; }
  if (json.asNumber(number) !== 42 || json.asString(text) !== "é🐈" || json.kind(nothing) !== "null") { return 3; }
  if (json.at(values, 3) !== null || json.get(root, "missing") !== null || json.asNumber(text) !== null) { return 4; }
  if (json.stringify(json.keys(root)) !== "[\"a\",\"z\"]" || json.stringify(json.items(values)) !== "[42,\"é🐈\",null]") { return 5; }
  if (json.stringify(root) !== "{\"a\":[42,\"é🐈\",null],\"z\":true}") { return 6; }
  if (json.stringifyPretty(json.parse("[0]"), 1) !== "[\n 0\n]") { return 7; }
  try { json.parse("[0,]"); return 8; } catch (message) {}
  print(42);
  return 42;
}
