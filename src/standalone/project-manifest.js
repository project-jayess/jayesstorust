import { mutable, push, pop, join } from "jayess:array";
import { iconImageDependency } from "../rust/application-icon-format.js";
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

export function projectManifest(extension) {
  const packageSection = "[package]\nname = \"jayess_program\"\nversion = \"0.0.0\"\nedition = \"2021\"\n";
  const parts = mutable([packageSection]);
  if (extension !== "") { push(parts, "build = \"src/jayess_native_build.rs\"\n"); }
  push(parts, "\n[workspace]\n");
  if (extension !== "" && extension !== ".ico") {
    push(parts, "\n");
    push(parts, decoderDependency());
  }
  return join(parts, "");
}
