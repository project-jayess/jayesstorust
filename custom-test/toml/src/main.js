import * as toml from "jayess:toml";
import * as json from "jayess:json";
import { print } from "jayess:console";

function main() {
  const config = toml.parse("title = \"demo\"\n[app]\nlimits.count = 42\nenabled = true\nlabels = [\"é\", \"two\"] # comment");
  const expected = "{\"app\":{\"enabled\":true,\"labels\":[\"é\",\"two\"],\"limits\":{\"count\":42}},\"title\":\"demo\"}";
  if (json.stringify(config) !== expected) { return 1; }
  if (json.stringify(toml.parse(toml.stringify(config))) !== expected) { return 2; }
  const formatted = toml.stringify({ app: { enabled: true, version: 1.5 } });
  if (json.stringify(toml.parse(formatted)) !== "{\"app\":{\"enabled\":true,\"version\":1.5}}") { return 3; }
  try { toml.parse("[app"); return 4; } catch (message) {}
  try { toml.stringify({ extra: null }); return 5; } catch (message) {}
  try { toml.parse("date = 2026-12-07"); return 6; } catch (message) {}
  print(42);
  return 42;
}
