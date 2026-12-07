import * as host from "jayess:process";
import * as path from "jayess:path";
import { print } from "jayess:console";

function main() {
  if (host.cwd() !== path.resolve()) { return 1; }
  var count = 0;
  for (const arg of host.argv()) {
    if (arg === "" || (count === 1 && arg !== "probe")) { return 2; }
    count = count + 1;
  }
  if (count === 0 || count > 2) { return 3; }
  const key = "JAYESS_PROCESS_PROBE";
  const value = host.getEnv(key);
  if (host.hasEnv(key) !== (value !== null) || (count === 2 && value !== "ready")) { return 4; }
  var foundKey = false;
  for (const name of host.envKeys()) { if (name === key) { foundKey = true; } }
  var foundEntry = false;
  for (const entry of host.envEntries()) {
    if (entry.key === key && entry.value === value) { foundEntry = true; }
  }
  if (foundKey !== foundEntry || foundKey !== (value !== null)) { return 5; }
  try { host.exit(1.5); return 6; } catch (message) { if (message === "") { return 7; } }
  try { host.getEnv(""); return 8; } catch (message) { if (message === "") { return 9; } }
  print(42);
  host.exit(42);
  return 10;
}
