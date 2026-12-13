import { join, length, mutable, pop, push } from "jayess:array";

export function featureList() {
  const features = mutable([""]);
  pop(features);
  return features;
}

export function addFeature(features, name) {
  for (const existing of features) {
    if (existing === name) { return; }
  }
  push(features, name);
}

export function cargoDependency(plan, crate) {
  for (const existing of plan.crates) {
    if (existing.packageName !== crate.packageName) { continue; }
    if (existing.path !== crate.path || existing.version !== crate.version) { return ""; }
    existing.defaultFeatures = existing.defaultFeatures || crate.defaultFeatures;
    for (const name of crate.features) { addFeature(existing.features, name); }
    return existing.alias;
  }
  const alias = join(["jayess_dep_", length(plan.crates)], "");
  push(plan.crates, { alias, packageName: crate.packageName, path: crate.path, version: crate.version,
    defaultFeatures: crate.defaultFeatures, features: crate.features });
  return alias;
}
