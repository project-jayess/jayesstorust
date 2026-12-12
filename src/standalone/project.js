import { dirname } from "jayess:path";
import { realPathSync } from "jayess:fs";
import { fileGraph } from "./file-graph.js";
import { emit } from "./emitter.js";
import { writeProject } from "./project-output.js";
import { buildExecutable } from "./cargo-executable.js";
import { loadProjectSettings } from "./project-settings.js";

function generateProject(entryFilename, directory, packageJson, requireMain) {
  const entry = realPathSync(entryFilename);
  const program = emit(fileGraph(entry));
  const settings = loadProjectSettings(entry, packageJson, program.executable);
  if (requireMain && !program.executable) { throw "A top-level function main() is required"; }
  const project = writeProject(program, directory, settings.icon);
  return { project, version: settings.version };
}

export function transpileFile(entryFilename = "", targetDirectory = "", packageJson = "") {
  return generateProject(entryFilename, targetDirectory, packageJson, false).project;
}

export function compileFile(entryFilename = "", targetDirectory = "", packageJson = "") {
  const generated = generateProject(entryFilename, targetDirectory, packageJson, true);
  const project = generated.project;
  const executablePath = buildExecutable(project, dirname(project.manifestPath), generated.version);
  return { manifestPath: project.manifestPath, entryPath: project.entryPath, executablePath };
}
