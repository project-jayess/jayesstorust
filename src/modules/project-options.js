import { dirname, resolve } from "node:path";
import { resolveCratePaths } from "./project-crates.js";
import { packageSourceRoots, partialSourceRoots } from "./partial-source-roots.js";

export function projectOptions(pkg, overrides) {
  const dirs = Object.hasOwn(overrides, "dirs") ? partialSourceRoots(overrides.dirs) : packageSourceRoots(pkg);
  if (!pkg) return { ...overrides, dirs };
  const options = { ...pkg.settings, ...overrides };
  options.dirs = dirs;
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
