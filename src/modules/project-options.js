import { dirname, resolve } from "node:path";
import { resolveCratePaths } from "./project-crates.js";

export function projectOptions(pkg, overrides) {
  if (!pkg) return overrides;
  const options = { ...pkg.settings, ...overrides };
  if (!Object.hasOwn(overrides, "cargoManifest") && options.cargoManifest !== undefined) {
    if (typeof options.cargoManifest !== "string" || !options.cargoManifest) {
      throw new TypeError(`${pkg.filename}: jayess.cargoManifest must be a path string`);
    }
    options.cargoManifest = resolve(dirname(pkg.filename), options.cargoManifest);
  }
  if (!Object.hasOwn(overrides, "rustCrates") && options.rustCrates !== undefined) {
    options.rustCrates = resolveCratePaths(options.rustCrates, pkg.filename);
  }
  return options;
}
