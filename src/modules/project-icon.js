import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, resolve } from "node:path";
import { supportsIconExtension } from "../rust/application-icon-format.js";
import { isInside } from "./source-file.js";

function iconSetting(pkg) {
  if (Object.hasOwn(pkg.settings, "icon")) return pkg.settings.icon;
  const legacy = pkg.manifest.jayessApp;
  if (legacy === undefined) return undefined;
  if (!legacy || typeof legacy !== "object" || Array.isArray(legacy)) {
    throw new Error(`${pkg.filename}: jayessApp must be an object`);
  }
  return legacy.icon;
}

export function projectIcon(pkg) {
  if (!pkg) return undefined;
  const icon = iconSetting(pkg);
  if (icon === undefined) return undefined;
  const fail = (message) => { throw new Error(`${pkg.filename}: ${message}`); };
  if (typeof icon !== "string" || !icon || /[\\:\0]/u.test(icon) || isAbsolute(icon)) {
    fail("jayess.icon requires a relative image path");
  }
  const extension = extname(icon).toLowerCase();
  if (!supportsIconExtension(extension)) fail("jayess.icon requires a supported raster image or ICO file");

  const root = realpathSync(dirname(pkg.filename));
  const path = resolve(root, icon);
  if (!isInside(root, path)) fail("jayess.icon escapes the package directory");
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) fail(`Cannot find application icon '${icon}'`);
  const filename = realpathSync(path);
  if (!isInside(root, filename)) fail("jayess.icon escapes the package directory");
  return { extension, bytes: readFileSync(filename) };
}
