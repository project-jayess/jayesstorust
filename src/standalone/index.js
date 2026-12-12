import { transpile as emitSource } from "./source.js";
import { transpileFile as emitProject, compileFile as buildProject } from "./project.js";

export function transpile(source = "") {
  return emitSource(source);
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return emitProject(entryFilename, targetDirectory, options.packageJson);
}

export function compileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return buildProject(entryFilename, targetDirectory, options.packageJson);
}
