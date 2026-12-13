import { asString, at, get, parse, stringify, stringifyPretty } from "jayess:json";
import { print } from "jayess:console";

function main() {
  const source = { value: ["a\"\t\n", "é"], count: 2 };
  const compact = stringify(source);
  if (compact !== "{\"count\":2,\"value\":[\"a\\\"\\u0009\\u000a\",\"é\"]}") { return 1; }
  if (stringifyPretty(source, 0) !== compact) { return 2; }
  const parsed = parse(compact);
  const values = get(parsed, "value");
  if (values === null) { return 3; }
  const first = at(values, 0);
  if (first === null || asString(first) !== "a\"\t\n" || at(values, 2) !== null) { return 4; }
  if (stringifyPretty({ a: ["é"] }) !== "{\n  \"a\": [\n    \"é\"\n  ]\n}") { return 5; }
  try { stringifyPretty(source, 1.5); return 6; } catch (message) {}
  print(42);
  return 42;
}
