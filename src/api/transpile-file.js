import { loadGraph } from "../modules/load-graph.js";
import { selectFunctions } from "../modules/select-functions.js";
import { analyzeModule, entryFunction } from "../semantic/analyze-module.js";
import { emitProject } from "../rust/emit-project.js";
import { writeProject } from "../rust/write-project.js";
import { completeSpecializations } from "../semantic/specialize-function.js";
import { prepareNativeExports } from "../semantic/prepare-native-exports.js";
import { validateWorkers } from "../semantic/validate-workers.js";
import { embedProjectAssets } from "../modules/embed-project-assets.js";

export function transpileFile(entryFilename, targetDirname, options = {}) {
  const { projectKind = "auto", catchExportErrors = false } = options;
  if (!["auto", "shared-library"].includes(projectKind)) throw new TypeError(`Unknown project kind '${projectKind}'`);
  const sharedLibrary = projectKind === "shared-library";
  if (typeof catchExportErrors !== "boolean" || (catchExportErrors && !sharedLibrary)) {
    throw new TypeError("catchExportErrors must be a boolean and requires a shared-library project when enabled");
  }
  const graph = loadGraph(entryFilename, options);
  const classes = new Map();
  for (const module of graph.ordered) analyzeModule(module, classes);
  const main = sharedLibrary ? null : entryFunction(graph.entry);
  if (sharedLibrary) prepareNativeExports(graph.entry, options);
  for (const module of graph.ordered.toReversed()) completeSpecializations(module);
  validateWorkers(graph.ordered);
  const reachable = selectFunctions(graph);
  const assets = embedProjectAssets(reachable);
  const project = emitProject(graph, main, reachable, sharedLibrary, catchExportErrors);
  return writeProject(targetDirname, { ...project, assets: [...assets, ...project.assets] });
}
