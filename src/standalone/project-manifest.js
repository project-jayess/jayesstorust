import { length, mutable, push, pop, join } from "jayess:array";
import { iconImageDependency } from "../rust/application-icon-format.js";
import { tomlVersion } from "../rust/toml-values.js";
import { quote } from "./rust-text.js";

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

export function projectManifest(extension, native, library) {
  const packageSection = "[package]\nname = \"jayess_program\"\nversion = \"0.0.0\"\nedition = \"2021\"\n";
  const parts = mutable([packageSection]);
  if (extension !== "") { push(parts, "build = \"src/jayess_native_build.rs\"\n"); }
  push(parts, "\n[workspace]\n");
  if (library) { push(parts, "\n[lib]\ncrate-type = [\"cdylib\"]\n"); }
  if (length(native.crates) > 0 || native.toml) {
    push(parts, "\n[dependencies]\n");
    if (native.toml) { push(parts, join(["jayess_toml = { package = \"toml\", version = ", quote(tomlVersion), " }\n"], "")); }
    for (const crate of native.crates) {
      push(parts, cargoDependency(crate));
    }
  }
  if (extension !== "") {
    push(parts, "\n");
    push(parts, decoderDependency());
  }
  return join(parts, "");
}
