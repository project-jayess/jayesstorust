import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export function readProjectCrates(entry) {
  let directory = dirname(entry);
  while (true) {
    const manifest = join(directory, "jayess.json");
    let source;
    try {
      source = readFileSync(manifest, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    if (source !== undefined) return definitions(source, manifest);
    const parent = dirname(directory);
    if (parent === directory) return {};
    directory = parent;
  }
}

function definitions(source, manifest) {
  let config;
  try {
    config = JSON.parse(source);
  } catch (error) {
    throw new Error(`Invalid project manifest '${manifest}': ${error.message}`);
  }
  if (!isObject(config)) {
    throw new Error(`Project manifest '${manifest}' requires an object for rustCrates`);
  }
  return resolveCratePaths(Object.hasOwn(config, "rustCrates") ? config.rustCrates : {}, manifest);
}

export function resolveCratePaths(crates, manifest) {
  if (!isObject(crates)) throw new Error(`Project manifest '${manifest}' requires an object for rustCrates`);
  return Object.fromEntries(Object.entries(crates).map(([name, definition]) => {
    if (isObject(definition) && typeof definition.path === "string" && definition.path.length > 0) {
      return [name, { ...definition, path: resolve(dirname(manifest), definition.path) }];
    }
    return [name, definition];
  }));
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
