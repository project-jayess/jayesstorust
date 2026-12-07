import { stringify, stringifyPretty } from "jayess:json";
import { mutable } from "jayess:object";
import { print } from "jayess:console";

function main() {
  const source = { items: [1, { enabled: true }], empty: [], object: {} };
  const expected = "{\n  \"items\": [\n    1,\n    {\n      \"enabled\": true\n    }\n  ],\n  \"empty\": [],\n  \"object\": {}\n}";
  if (stringifyPretty(source) !== expected || stringifyPretty(source, 0) !== stringify(source)) { return 1; }
  if (stringifyPretty(mutable({ z: "é", a: "first" }), 1) !== "{\n \"a\": \"first\",\n \"z\": \"é\"\n}") { return 2; }
  if (stringifyPretty(null) !== "null") { return 3; }
  try { stringifyPretty({}, -1); return 4; } catch (message) {}
  try { stringifyPretty({}, 0.5); return 5; } catch (message) {}
  print(42);
  return 42;
}
