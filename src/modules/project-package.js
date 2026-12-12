import { readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

function nearestPackage(entry) {
  for (let directory = dirname(entry); ; directory = dirname(directory)) {
    const filename = join(directory, "package.json");
    if (statSync(filename, { throwIfNoEntry: false })?.isFile()) return filename;
    if (dirname(directory) === directory) return undefined;
  }
}

export function readProjectPackage(entry, packageJson = "") {
  if (typeof packageJson !== "string") throw new TypeError("packageJson must be a path string");
  const filename = packageJson ? resolve(packageJson) : nearestPackage(entry);
  if (!filename) return undefined;
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(filename, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw new Error(`Cannot read project package '${filename}': ${error.message}`, { cause: error });
  }
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error(`Project package '${filename}' must contain a JSON object`);
  }
  const jayess = manifest.jayess;
  if (jayess == null || typeof jayess === "string") return { filename, manifest, settings: {} };
  if (typeof jayess !== "object" || Array.isArray(jayess)) {
    throw new Error(`Project package '${filename}' requires a settings object for jayess`);
  }
  return { filename, manifest, settings: jayess };
}
