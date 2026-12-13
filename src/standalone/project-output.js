import { createDirectoriesSync, listSync, lstatSync, realPathSync, writeNewTextSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { join as textJoin } from "jayess:array";
import { copySync } from "jayess:stream";
import { iconBuildSources } from "../rust/application-icon-build.js";
import { projectManifest } from "./project-manifest.js";
import { quote } from "./rust-text.js";

function writeIcon(directory, icon) {
  const filename = textJoin(["jayess_app_icon", icon.extension], "");
  copySync(icon.filename, join(directory, filename));
  for (const source of iconBuildSources(icon.extension === ".ico")) {
    writeNewTextSync(join(directory, source.filename), source.source);
  }
  const build = textJoin(["mod jayess_icon_build;\nfn main() {\n    jayess_icon_build::embed(",
    quote(textJoin(["src/", filename], "")), ");\n}\n"], "");
  writeNewTextSync(join(directory, "jayess_native_build.rs"), build);
}

export function writeProject(result, directory, icon, native) {
  const requested = resolve(directory);
  const metadata = lstatSync(requested);
  if (metadata.exists && (!metadata.isDirectory || metadata.isSymbolicLink)) {
    throw "Compiler output must be a real directory";
  }
  createDirectoriesSync(requested);
  const root = realPathSync(requested);
  for (const existing of listSync(root)) { throw "Compiler output directory must be empty"; }

  const manifestPath = join(root, "Cargo.toml");
  const headerPath = result.header === "" ? null : join(root, "jayess.h");
  const sources = join(root, "src");
  const entryPath = join(sources, result.executable ? "main.rs" : "lib.rs");
  writeNewTextSync(manifestPath, projectManifest(icon.extension, native, headerPath !== null));
  createDirectoriesSync(sources);
  if (lstatSync(sources).isSymbolicLink || dirname(realPathSync(sources)) !== root) {
    throw "Invalid generated source directory";
  }
  if (icon.filename !== "") { writeIcon(sources, icon); }
  writeNewTextSync(entryPath, result.rust);
  if (headerPath !== null) { writeNewTextSync(headerPath, result.header); }
  return { manifestPath, entryPath, headerPath };
}
