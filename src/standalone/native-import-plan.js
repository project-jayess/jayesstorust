import { mutable, pop } from "jayess:array";
import { parse } from "jayess:json";
import { memberList } from "./module-members.js";
import { featureList } from "./cargo-dependencies.js";
import { assetList } from "./asset-plan.js";

export function nativeModuleEntry(specifier = "", scope = "", alias = "", functions = parse("{}"), typed = false) {
  return { specifier, scope, alias, exports: memberList(), functions, typed };
}

export function nativePlan(fileProject = false) {
  const crates = mutable([{ alias: "", target: "", packageName: "", path: "", version: "", defaultFeatures: true, features: featureList() }]);
  const modules = mutable([nativeModuleEntry()]);
  const wrappers = mutable([""]);
  const runtimeCrates = mutable([{ name: "", alias: "" }]);
  pop(crates);
  pop(modules);
  pop(wrappers);
  pop(runtimeCrates);
  return { crates, modules, wrappers, runtimeCrates, assets: assetList(), fileProject, typed: false, rustAwareResolver: false };
}

export function nativeModule(plan, specifier, scope) {
  for (const module of plan.modules) {
    if (module.specifier === specifier && module.scope === scope) { return module; }
  }
  return null;
}
