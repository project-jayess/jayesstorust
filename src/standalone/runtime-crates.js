import { join, push } from "jayess:array";
import { uuidDependency } from "../rust/uuid-runtime.js";
import { cargoDependency, featureList } from "./cargo-dependencies.js";
import { fail } from "./cursor.js";
import { tempFilesystemRuntime } from "./runtime-filesystem-temp.js";
import { runtimeUuidV4 } from "./runtime-uuid.js";

const dependencies = [uuidDependency];

function registerRuntimeCrate(native, name) {
  for (const dependency of dependencies) {
    if (dependency.name !== name) { continue; }
    const features = featureList();
    for (const feature of dependency.location.features) { push(features, feature); }
    return cargoDependency(native, { packageName: name, path: "", version: dependency.location.version,
      defaultFeatures: true, features });
  }
  throw join(["Unknown standalone runtime crate '", name, "'"], "");
}

export function requireRuntimeCrate(native, member, syntax) {
  const name = member.runtimeCrate;
  if (name === "") { return; }
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === name) { return; }
  }
  if (!native.fileProject) {
    fail(syntax, join(["'", member.name, "' requires transpileFile() to emit Cargo dependencies"], ""));
  }
  const alias = registerRuntimeCrate(native, name);
  if (alias === "") { fail(syntax, join(["Conflicting Cargo sources for Rust crate '", name, "'"], "")); }
  push(native.runtimeCrates, { name, alias });
}

export function emitRuntimeCrates(native) {
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === "uuid") { return join([runtimeUuidV4(loaded.alias), tempFilesystemRuntime()], ""); }
  }
  return "";
}
