import { dirname, resolve } from "jayess:path";
import { get, asString, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { artifactVersion } from "./artifact-version.js";
import { stringField } from "./json-fields.js";
import { libraryOptions } from "./library-options.js";
import { optionBoolean, optionText, optionValue } from "./compiler-options.js";
import { readProjectPackage } from "./project-package.js";
import { partialSourceRoots } from "./partial-source-roots.js";

function fail(filename, message) {
  throw join([filename, ": ", message], "");
}

function selectCargoManifest(settings, filename, requested) {
  if (requested !== "") { return resolve(requested); }
  const field = get(settings, "cargoManifest");
  if (field === null) { return ""; }
  const name = asString(field) ?? "";
  if (name === "") { fail(filename, "jayess.cargoManifest must be a path string"); }
  return resolve(dirname(filename), name);
}

export function requestedPath(options, name) {
  const field = get(options, name);
  if (field === null) { return ""; }
  const value = asString(field);
  if (value === null) { throw join([name, " must be a path string"], ""); }
  return value ?? "";
}

export function loadProjectSettings(entry, options) {
  const projectPackage = readProjectPackage(entry, requestedPath(options, "packageJson"));
  const settings = projectPackage.settings;
  const packagePath = projectPackage.filename;
  const location = packagePath === "" ? entry : packagePath;
  const filename = optionText(optionValue(options, settings, "filename"), "filename", entry);
  const consoleEnabled = optionBoolean(optionValue(options, settings, "console"), "console", true);
  const library = libraryOptions(settings, options, location);
  const version = artifactVersion(projectPackage.manifest, optionValue(options, settings, "versionedArtifacts"), location);
  const directCrates = get(options, "rustCrates");
  const rustCrates = directCrates ?? get(settings, "rustCrates") ?? parse("{}");
  if (kind(rustCrates) !== "object") {
    fail(location, directCrates === null ? "jayess.rustCrates requires a settings object" : "rustCrates requires a settings object");
  }
  const crateDirectory = directCrates === null ? dirname(location) : resolve(".");
  return { projectPackage, filename, version, appName: stringField(projectPackage.manifest, "name") ?? "",
    rustCrates, crateDirectory, library, consoleEnabled, dirs: partialSourceRoots(options, projectPackage),
    cargoManifest: selectCargoManifest(settings, packagePath, requestedPath(options, "cargoManifest")) };
}
