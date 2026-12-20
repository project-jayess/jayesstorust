import { realpathSync } from "node:fs";
import { loadGraph } from "../modules/load-graph.js";
import { selectFunctions } from "../modules/select-functions.js";
import { analyzeModule, entryFunction } from "../semantic/analyze-module.js";
import { emitProject } from "../rust/emit-project.js";
import { writeProject } from "../rust/write-project.js";
import { completeSpecializations } from "../semantic/specialize-function.js";
import { prepareNativeExports } from "../semantic/prepare-native-exports.js";
import { validateWorkers } from "../semantic/validate-workers.js";
import { embedProjectAssets } from "../modules/embed-project-assets.js";
import { readProjectPackage } from "../modules/project-package.js";
import { projectIcon } from "../modules/project-icon.js";
import { projectOptions } from "../modules/project-options.js";
import { artifactVersion } from "../modules/artifact-version.js";

export function transpileFile(entryFilename, targetDirname, options) {
  return generateProject(entryFilename, targetDirname, options).project;
}

export function generateProject(entryFilename, targetDirname, overrides = {}) {
  const entryPath = realpathSync(entryFilename);
  const pkg = readProjectPackage(entryPath, overrides.packageJson);
  const options = projectOptions(pkg, overrides);
  const version = artifactVersion(pkg, options.versionedArtifacts);
  const { projectKind = "auto", catchExportErrors = false, filename = entryFilename, console: consoleEnabled = true } = options;
  if (typeof consoleEnabled !== "boolean") throw new TypeError("console must be a boolean");
  if (!["auto", "shared-library"].includes(projectKind)) throw new TypeError(`Unknown project kind '${projectKind}'`);
  const sharedLibrary = projectKind === "shared-library";
  if (typeof catchExportErrors !== "boolean" || (catchExportErrors && !sharedLibrary)) {
    throw new TypeError("catchExportErrors must be a boolean and requires a shared-library project when enabled");
  }
  const graph = loadGraph(entryPath, { ...options, filename });
  const classes = new Map();
  for (const module of graph.ordered) analyzeModule(module, classes);
  const main = sharedLibrary ? null : entryFunction(graph.entry);
  if (sharedLibrary) prepareNativeExports(graph.entry, options);
  for (const module of graph.ordered.toReversed()) completeSpecializations(module);
  validateWorkers(graph.ordered);
  const reachable = selectFunctions(graph);
  const assets = embedProjectAssets(reachable);
  const icon = main ? projectIcon(pkg) : undefined;
  const project = emitProject(graph, main, reachable, { sharedLibrary, catchExportErrors, icon, consoleEnabled });
  const paths = writeProject(targetDirname, { ...project, assets: [...assets, ...project.assets] });
  const appName = icon || project.cef ? (typeof pkg.manifest.name === "string" ? pkg.manifest.name : "") : undefined;
  return { project: paths, version, appName, cef: project.cef };
}
