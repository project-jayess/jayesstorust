import { createDirectoriesSync, listSync, lstatSync, realPathSync, writeNewTextSync } from "jayess:fs";
import { dirname, join, resolve } from "jayess:path";
import { join as textJoin } from "jayess:array";
import { copySync } from "jayess:stream";
import { desktop_sources } from "rust:jayess_desktop_sources";
import { cefIconBuildSource, iconBuildSources } from "../rust/application-icon-build.js";
import { projectManifest } from "./project-manifest.js";
import { writeProjectAssets } from "./project-assets.js";
import { quote } from "./rust-text.js";
import { hasCef } from "./webgui-members.js";
import { cefBundleSources, cefLinkerSetup } from "../rust/cef-build.js";

function writeIcon(directory, icon, cef) {
  const filename = textJoin(["jayess_app_icon", icon.extension], "");
  copySync(icon.filename, join(directory, filename));
  for (const source of iconBuildSources(icon.extension === ".ico", cef)) {
    writeNewTextSync(join(directory, source.filename), source.source);
  }
  if (cef) { writeNewTextSync(join(directory, cefIconBuildSource.filename), cefIconBuildSource.source); }
  return textJoin(["    jayess_icon_build::embed(", quote(textJoin(["src/", filename], "")), ");\n"], "");
}

export function writeProject(result, directory, icon, native, consoleEnabled) {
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
  const cef = hasCef(native);
  if (cef) {
    for (const filename of cefBundleSources) {
      writeNewTextSync(join(sources, filename), desktop_sources(filename));
    }
  }
  if (icon.filename !== "" || cef) {
    const iconCall = icon.filename === "" ? "" : writeIcon(sources, icon, cef);
    const iconFile = iconCall === "" ? "" : textJoin(["jayess_app_icon", icon.extension], "");
    const build = textJoin([iconCall === "" ? "" : "mod jayess_icon_build;\n", "fn main() {\n", iconCall,
      cef ? cefLinkerSetup(consoleEnabled, iconFile) : "", "}\n"], "");
    writeNewTextSync(join(sources, "jayess_native_build.rs"), build);
  }
  writeProjectAssets(sources, native.assets);
  writeNewTextSync(entryPath, result.rust);
  if (headerPath !== null) { writeNewTextSync(headerPath, result.header); }
  return { manifestPath, entryPath, headerPath };
}
