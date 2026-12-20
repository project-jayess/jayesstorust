import { dirname, resolve } from "jayess:path";
import { realPathSync } from "jayess:fs";
import { parse } from "jayess:json";
import { fileGraph } from "./file-graph.js";
import { emit } from "./emitter.js";
import { writeProject } from "./project-output.js";
import { buildArtifact } from "./cargo-build.js";
import { loadProjectSettings } from "./project-settings.js";
import { desktopArtifact } from "./desktop-artifact.js";
import { nativeImports } from "./native-crates.js";
import { projectIcon } from "./project-icon.js";
import { validateProjectAssets } from "./project-assets.js";
import { partialSourceCatalog } from "./partial-source-catalog.js";
import { hasCef } from "./webgui-members.js";

function generateProject(entryFilename, directory, options, requireBuildTarget) {
  const entry = realPathSync(entryFilename);
  const settings = loadProjectSettings(entry, options);
  const graph = fileGraph(entry, settings.filename, partialSourceCatalog(entry, settings.dirs));
  const native = nativeImports(graph, entry, settings, requireBuildTarget ? resolve(directory) : "");
  const program = emit(graph, native, settings.library, settings.consoleEnabled);
  validateProjectAssets(native.assets);
  if (requireBuildTarget && !program.executable && !settings.library.enabled) {
    throw "A top-level function main() is required";
  }
  const pkg = settings.projectPackage;
  const icon = program.executable ? projectIcon(pkg.manifest, pkg.settings, pkg.filename) : { filename: "", extension: "" };
  const project = writeProject(program, directory, icon, native, settings.consoleEnabled);
  return { project, version: settings.version, icon: icon.filename !== "", appName: settings.appName, cef: hasCef(native) };
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  return generateProject(entryFilename, targetDirectory, options, false).project;
}

export function compileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  const generated = generateProject(entryFilename, targetDirectory, options, true);
  const project = generated.project;
  const root = dirname(project.manifestPath);
  const library = project.headerPath !== null;
  const built = buildArtifact(project, root, generated.version, generated.icon, library, generated.cef, generated.appName);
  const desktop = library ? { bundlePath: null, desktopPath: null, iconPath: null }
    : desktopArtifact(root, built.path, built.iconDirectory, generated.appName);
  return { manifestPath: project.manifestPath, entryPath: project.entryPath, headerPath: project.headerPath,
    executablePath: library ? null : built.path, libraryPath: library ? built.path : null,
    bundlePath: built.bundlePath === "" ? desktop.bundlePath : built.bundlePath, desktopPath: desktop.desktopPath,
    iconPath: built.iconPath === "" ? desktop.iconPath : built.iconPath };
}
