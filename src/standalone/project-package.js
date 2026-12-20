import { readTextSync, statSync } from "jayess:fs";
import { resolve } from "jayess:path";
import { get, kind, parse } from "jayess:json";
import { join } from "jayess:array";
import { nearestFile } from "./project-metadata.js";

function packageSettings(manifest, filename) {
  const value = get(manifest, "jayess");
  if (value === null) { return parse("{}"); }
  const type = kind(value);
  if (type === "string" || type === "null") { return parse("{}"); }
  if (type !== "object") { throw join([filename, ": jayess requires a settings object"], ""); }
  return value ?? parse("{}");
}

export function readProjectPackage(entry, requested) {
  const filename = requested === "" ? nearestFile(entry, "package.json") : resolve(requested);
  if (filename === "") { return { filename, manifest: parse("{}"), settings: parse("{}") }; }
  const metadata = statSync(filename);
  if (!metadata.exists) { return { filename, manifest: parse("{}"), settings: parse("{}") }; }
  if (!metadata.isFile) { throw join([filename, ": Project package must be a file"], ""); }
  const manifest = parse(readTextSync(filename));
  if (kind(manifest) !== "object") { throw join([filename, ": Project package must contain a JSON object"], ""); }
  return { filename, manifest, settings: packageSettings(manifest, filename) };
}
