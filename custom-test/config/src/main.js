import * as config from "jayess:config";
import * as json from "jayess:json";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const base = config.loadSync("custom-test/config/fixtures/base.JSON");
  const nested = waitSync(config.load("custom-test/config/fixtures/overlay.toml"));
  const ini = config.loadIniSync("custom-test/config/fixtures/service.ini");
  const dotenv = config.loadSync("custom-test/config/fixtures/example.env");
  const result = config.merge(config.merge(base, nested), { mode: "native" });
  if (json.asString(config.requireKey(result, "mode")) !== "native") { return 1; }
  if (json.stringify(config.requireKey(result, "app")) !== "{\"count\":42}") { return 2; }
  if (json.asNumber(config.get(result, "missing", 42)) !== 42) { return 3; }
  if (json.asString(config.requireKey(dotenv, "MODE")) !== "local") { return 4; }
  if (json.stringify(config.requireKey(ini, "service")) !== "{\"host\":\"localhost\"}") { return 5; }
  try { config.loadSync("unknown.txt"); return 6; } catch (message) {}
  try { config.requireKey(result, "missing"); return 7; } catch (message) {}
  print(42);
  return 42;
}
