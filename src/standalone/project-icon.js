import { realPathSync, statSync } from "jayess:fs";
import { dirname, extname, isAbsolute, join as pathJoin } from "jayess:path";
import { get, asString, kind } from "jayess:json";
import { includes, toLower } from "jayess:string";
import { join } from "jayess:array";
import { inside } from "./source-path.js";
import { supportsIconExtension } from "../rust/application-icon-format.js";

function fail(filename, message) {
  throw join([filename, ": ", message], "");
}

function configuredIcon(manifest, settings, filename) {
  const icon = settings === null ? null : get(settings, "icon");
  if (icon !== null) { return icon; }
  const legacy = get(manifest, "jayessApp");
  if (legacy === null) { return null; }
  if (kind(legacy) !== "object") { fail(filename, "jayessApp must be an object"); }
  return get(legacy, "icon");
}

export function projectIcon(manifest, settings, filename) {
  const value = configuredIcon(manifest, settings, filename);
  if (value === null) { return { filename: "", extension: "" }; }
  const icon = asString(value) ?? "";
  if (icon === "" || isAbsolute(icon) || includes(icon, "\\") || includes(icon, ":") || includes(icon, "\0")) {
    fail(filename, "jayess.icon requires a relative image path");
  }
  const extension = toLower(extname(icon));
  if (!supportsIconExtension(extension)) { fail(filename, "jayess.icon requires a supported raster image or ICO file"); }
  const root = realPathSync(dirname(filename));
  const path = pathJoin(root, icon);
  if (!inside(root, path)) { fail(filename, "jayess.icon escapes the package directory"); }
  if (!statSync(path).isFile) { fail(filename, join(["Cannot find application icon '", icon, "'"], "")); }
  const canonical = realPathSync(path);
  if (!inside(root, canonical)) { fail(filename, "jayess.icon escapes the package directory"); }
  return { filename: canonical, extension };
}
