import { dirname, resolve } from "jayess:path";
import { realPathSync } from "jayess:fs";
import { get } from "jayess:array";
import { parse } from "jayess:json";
import { fileGraph } from "./file-graph.js";
import { emit } from "./emitter.js";
import { writeProject } from "./project-output.js";
import { buildArtifact } from "./cargo-build.js";
import { loadProjectSettings } from "./project-settings.js";
import { desktopArtifact } from "./desktop-artifact.js";
import { functionIndex } from "./link.js";
import { nativeImports } from "./native-crates.js";

function generateProject(entryFilename, directory, options, requireBuildTarget) {
  const entry = realPathSync(entryFilename);
  const graph = fileGraph(entry);
  const source = get(graph, 0);
  if (source === null) { throw "Missing entry module"; }
  const settings = loadProjectSettings(entry, options, functionIndex(source, "main") >= 0);
  const native = nativeImports(graph, entry, settings, requireBuildTarget ? resolve(directory) : "");
  const program = emit(graph, native, settings.library);
  if (requireBuildTarget && !program.executable && !settings.library.enabled) {
    throw "A top-level function main() is required";
  }
  const project = writeProject(program, directory, settings.icon, native);
  return { project, version: settings.version, icon: settings.icon.filename !== "", appName: settings.appName };
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  return generateProject(entryFilename, targetDirectory, options, false).project;
}

export function compileFile(entryFilename = "", targetDirectory = "", options = parse("{}")) {
  const generated = generateProject(entryFilename, targetDirectory, options, true);
  const project = generated.project;
  const root = dirname(project.manifestPath);
  const library = project.headerPath !== null;
  const built = buildArtifact(project, root, generated.version, generated.icon, library);
  const desktop = library ? { bundlePath: null, desktopPath: null, iconPath: null }
    : desktopArtifact(root, built.path, built.iconDirectory, generated.appName);
  return { manifestPath: project.manifestPath, entryPath: project.entryPath, headerPath: project.headerPath,
    executablePath: library ? null : built.path, libraryPath: library ? built.path : null,
    bundlePath: desktop.bundlePath, desktopPath: desktop.desktopPath, iconPath: desktop.iconPath };
}
