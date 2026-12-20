import { transpile as emitSource } from "./source.js";
import { transpileFile as emitProject, compileFile as buildProject } from "./project.js";
import { compilerOptions } from "./compiler-options.js";

export function transpile(source = "", options = { filename: "<source>" }) {
  return emitSource(source, compilerOptions(options));
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return emitProject(entryFilename, targetDirectory, compilerOptions(options));
}

export function compileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return buildProject(entryFilename, targetDirectory, compilerOptions(options));
}
