import { kind, parse, stringify } from "jayess:json";
import { transpile as emitSource } from "./source.js";
import { transpileFile as emitProject, compileFile as buildProject } from "./project.js";

export function transpile(source = "") {
  return emitSource(source);
}

function fileOptions(options) {
  const config = parse(stringify(options));
  if (kind(config) !== "object") { throw "Compiler file options require a record"; }
  return config;
}

export function transpileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return emitProject(entryFilename, targetDirectory, fileOptions(options));
}

export function compileFile(entryFilename = "", targetDirectory = "", options = { packageJson: "" }) {
  return buildProject(entryFilename, targetDirectory, fileOptions(options));
}
