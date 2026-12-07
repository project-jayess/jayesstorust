import * as yaml from "jayess:yaml";
import * as json from "jayess:json";
import { print } from "jayess:console";

function main() {
  const config = yaml.parse("service:\n  ready: true\n  names: [native, \"quoted,#\", null, 42]\n\"key:part\": \"#text\" # comment");
  const expected = "{\"key:part\":\"#text\",\"service\":{\"names\":[\"native\",\"quoted,#\",null,42],\"ready\":true}}";
  if (json.stringify(config) !== expected) { return 1; }
  if (json.stringify(yaml.parse(yaml.stringify(config))) !== expected) { return 2; }
  const formatted = yaml.stringify({ service: { ready: true }, items: [] });
  if (json.stringify(yaml.parse(formatted)) !== "{\"items\":[],\"service\":{\"ready\":true}}") { return 3; }
  try { yaml.parse("  bad: value"); return 4; } catch (message) {}
  try { yaml.parse("bad: [one, two"); return 5; } catch (message) {}
  try { yaml.stringify({ a: { b: { c: 42 } } }); return 6; } catch (message) {}
  print(42);
  return 42;
}
