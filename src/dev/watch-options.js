import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { readProjectPackage } from "../modules/project-package.js";

export function containsDirectory(parent, directory) {
  const path = relative(parent, directory);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`);
}

function watchObject(value = {}, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

export function resolveWatchOptions(entry, root, watch) {
  const pkg = readProjectPackage(entry);
  const configured = watchObject(pkg?.settings.watch, "jayess.watch");
  const overrides = watchObject(watch, "watch");
  return { include: directories("include"), exclude: directories("exclude") };

  function directories(key) {
    const override = overrides[key] !== undefined;
    const paths = override ? overrides[key] : configured[key];
    if (paths === undefined) return [];
    const label = `${override ? "watch" : "jayess.watch"}.${key}`;
    if (!Array.isArray(paths) || paths.some((path) => typeof path !== "string" || !path.trim())) {
      throw new TypeError(`${label} must be an array of nonempty directory paths`);
    }
    const base = override ? root : dirname(pkg.filename);
    return paths.map((path) => {
      const directory = resolve(base, path);
      if (!containsDirectory(root, directory)) {
        throw new Error(`${label} path '${path}' must be inside the project directory`);
      }
      return directory;
    });
  }
}
