import { join, mutable, push } from "jayess:array";
import { runtimeCli } from "./runtime-cli.js";
import { runtimeMime } from "./runtime-mime.js";
import { runtimeTcp } from "./runtime-tcp.js";
import { runtimeTime } from "./runtime-time.js";
import { runtimeTimers } from "./runtime-timers.js";
import { runtimeValidation } from "./runtime-validation.js";
import { runtimeXmlData } from "./runtime-xml.js";
import { runtimeYaml } from "./runtime-yaml.js";
import { utilityModule } from "./utility-modules.js";
import { hostIoModule } from "./host-io-modules.js";

function runtimeFor(specifier) {
  if (specifier === "jayess:cli") { return runtimeCli(); }
  if (specifier === "jayess:mime") { return runtimeMime(); }
  if (specifier === "jayess:net") { return runtimeTcp(); }
  if (specifier === "jayess:time") { return runtimeTime(); }
  if (specifier === "jayess:timers") { return runtimeTimers(); }
  if (specifier === "jayess:validate") { return runtimeValidation(); }
  if (specifier === "jayess:xml") { return runtimeXmlData(); }
  if (specifier === "jayess:yaml") { return runtimeYaml(); }
  return "";
}

function alreadyEmitted(names, specifier) {
  for (const name of names) { if (name === specifier) { return true; } }
  return false;
}

export function optionalRuntime(modules) {
  const names = mutable([""]);
  const fragments = mutable([""]);
  for (const module of modules) {
    for (const edge of module.edges) {
      const utility = utilityModule(edge.specifier) ?? hostIoModule(edge.specifier);
      const key = utility === null ? edge.specifier : utility.key;
      if (alreadyEmitted(names, key)) { continue; }
      const fragment = utility === null ? runtimeFor(edge.specifier) : utility.emit();
      if (fragment !== "") {
        push(fragments, fragment);
        push(names, key);
      }
    }
  }
  return join(fragments, "");
}
