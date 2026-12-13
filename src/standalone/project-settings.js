import { readTextSync, statSync } from "jayess:fs";
import { dirname, resolve } from "jayess:path";
import { get, asString, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { artifactVersion } from "./artifact-version.js";
import { stringField } from "./json-fields.js";
import { projectIcon } from "./project-icon.js";
import { nearestFile } from "./project-metadata.js";
import { libraryOptions } from "./library-options.js";

function fail(filename, message) {
  throw join([filename, ": ", message], "");
}

function projectSettings(manifest, filename) {
  const settings = get(manifest, "jayess");
  if (settings === null) { return null; }
  const type = kind(settings);
  if (type === "string" || type === "null") { return null; }
  if (type !== "object") { fail(filename, "jayess requires a settings object"); }
  return settings;
}

function selectCargoManifest(settings, filename, requested) {
  if (requested !== "") { return requested; }
  const field = settings === null ? null : get(settings, "cargoManifest");
  if (field === null) { return ""; }
  const name = asString(field) ?? "";
  if (name === "") { fail(filename, "jayess.cargoManifest must be a path string"); }
  return resolve(dirname(filename), name);
}

function requestedPath(options, name) {
  const field = get(options, name);
  if (field === null) { return ""; }
  const value = asString(field);
  if (value === null) { throw join([name, " must be a path string"], ""); }
  return value ?? "";
}

export function loadProjectSettings(entry, options, executable) {
  const packageJson = requestedPath(options, "packageJson");
  const cargoManifest = requestedPath(options, "cargoManifest");
  const requested = cargoManifest === "" ? "" : resolve(cargoManifest);
  const filename = packageJson === "" ? nearestFile(entry, "package.json") : resolve(packageJson);
  var manifest = parse("{}");
  if (filename !== "") {
    const metadata = statSync(filename);
    if (metadata.exists) {
      if (!metadata.isFile) { fail(filename, "Project package must be a file"); }
      manifest = parse(readTextSync(filename));
      if (kind(manifest) !== "object") { fail(filename, "Project package must contain a JSON object"); }
    }
  }
  const settings = projectSettings(manifest, filename);
  const library = libraryOptions(settings, options, filename === "" ? entry : filename);
  const version = artifactVersion(manifest, settings, filename);
  const icon = executable && !library.enabled ? projectIcon(manifest, settings, filename) : { filename: "", extension: "" };
  const rustCrates = (settings === null ? null : get(settings, "rustCrates")) ?? parse("{}");
  if (kind(rustCrates) !== "object") { fail(filename, "jayess.rustCrates requires a settings object"); }
  return { icon, version, appName: stringField(manifest, "name") ?? "", packagePath: filename, rustCrates, library,
    cargoManifest: selectCargoManifest(settings, filename, requested) };
}
