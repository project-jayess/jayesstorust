import { readTextSync, statSync } from "jayess:fs";
import { dirname, join as pathJoin, resolve } from "jayess:path";
import { get, asString, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { artifactVersion } from "./artifact-version.js";
import { projectIcon } from "./project-icon.js";

function nearestPackage(entry) {
  var directory = dirname(entry);
  while (true) {
    const filename = pathJoin(directory, "package.json");
    if (statSync(filename).isFile) { return filename; }
    const parent = dirname(directory);
    if (parent === directory) { return ""; }
    directory = parent;
  }
  return "";
}

function fail(filename, message) {
  throw join([filename, ": ", message], "");
}

function projectSettings(manifest, filename) {
  const settings = get(manifest, "jayess");
  if (settings === null) { return null; }
  const type = kind(settings);
  if (type === "string" || type === "null") { return null; }
  if (type !== "object") { fail(filename, "jayess requires a settings object"); }
  const projectKind = get(settings, "projectKind");
  if (projectKind !== null && asString(projectKind) !== "auto") {
    fail(filename, "The standalone compiler supports only 'auto' for jayess.projectKind");
  }
  return settings;
}

export function loadProjectSettings(entry, packageJson, executable) {
  const defaults = { icon: { filename: "", extension: "" }, version: "" };
  const filename = packageJson === "" ? nearestPackage(entry) : resolve(packageJson);
  if (filename === "") { return defaults; }
  const metadata = statSync(filename);
  if (!metadata.exists) { return defaults; }
  if (!metadata.isFile) { fail(filename, "Project package must be a file"); }
  const manifest = parse(readTextSync(filename));
  if (kind(manifest) !== "object") { fail(filename, "Project package must contain a JSON object"); }
  const settings = projectSettings(manifest, filename);
  const version = artifactVersion(manifest, settings, filename);
  const icon = executable ? projectIcon(manifest, settings, filename) : defaults.icon;
  return { icon, version };
}
