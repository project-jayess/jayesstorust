import { length, mutable, push, pop, join } from "jayess:array";
import { iconImageDependency } from "../rust/application-icon-format.js";
import { quote } from "./rust-text.js";
import { hasCef } from "./webgui-members.js";
import { cefClientManifest } from "../rust/cef-build.js";

function decoderDependency() {
  const decoder = iconImageDependency();
  const features = mutable([""]);
  pop(features);
  for (const feature of decoder.location.features) { push(features, quote(feature)); }
  return join(["[build-dependencies]\n", decoder.alias, " = { package = ", quote(decoder.name),
    ", version = ", quote(decoder.location.version), ", default-features = false, features = [",
    join(features, ","), "] }\n"], "");
}

function cargoDependency(crate) {
  const fields = mutable([join(["package = ", quote(crate.packageName)], "")]);
  if (crate.path !== "") { push(fields, join(["path = ", quote(crate.path)], "")); }
  if (crate.version !== "") { push(fields, join(["version = ", quote(crate.version)], "")); }
  if (!crate.defaultFeatures) { push(fields, "default-features = false"); }
  if (length(crate.features) > 0) {
    const features = mutable([""]);
    pop(features);
    for (const feature of crate.features) { push(features, quote(feature)); }
    push(fields, join(["features = [", join(features, ", "), "]"], ""));
  }
  return join([crate.alias, " = { ", join(fields, ", "), " }\n"], "");
}

function hasTarget(targets, candidate) {
  for (const target of targets) { if (target === candidate) { return true; } }
  return false;
}

function dependencyTables(crates) {
  const targets = mutable([""]);
  pop(targets);
  const lines = mutable([""]);
  for (const crate of crates) {
    if (!hasTarget(targets, crate.target)) { push(targets, crate.target); }
  }
  for (const target of targets) {
    push(lines, target === "" ? "\n[dependencies]\n" : join(["\n[target.", quote(target), ".dependencies]\n"], ""));
    for (const crate of crates) {
      if (crate.target === target) { push(lines, cargoDependency(crate)); }
    }
  }
  return join(lines, "");
}

export function projectManifest(extension, native, library) {
  const packageSection = "[package]\nname = \"jayess_program\"\nversion = \"0.0.0\"\nedition = \"2021\"\n";
  const parts = mutable([packageSection]);
  if (extension !== "" || hasCef(native)) { push(parts, "build = \"src/jayess_native_build.rs\"\n"); }
  if (hasCef(native)) { push(parts, "default-run = \"jayess_program\"\n"); }
  push(parts, "\n[workspace]\n");
  if (native.rustAwareResolver) { push(parts, "resolver = \"3\"\n"); }
  if (hasCef(native)) { push(parts, join(["\n", cefClientManifest, "\n"], "")); }
  else if (library) { push(parts, "\n[lib]\ncrate-type = [\"cdylib\"]\n"); }
  push(parts, dependencyTables(native.crates));
  if (extension !== "") {
    push(parts, "\n");
    push(parts, decoderDependency());
  }
  return join(parts, "");
}
