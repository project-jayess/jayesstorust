import { readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parse } from "smol-toml";
import { rustExports } from "./rust-signatures.js";
import { rustModuleFileLoader } from "./rust-module-files.js";
import { MissingRegistrySource, registrySourceKey } from "./registry-source.js";

function readToml(path) {
  try {
    return parse(readFileSync(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw new Error(`Cannot read Cargo manifest or lockfile '${path}': ${error.message}`);
  }
}

export function cargoProject(entry, explicit) {
  if (explicit !== undefined) {
    const path = resolve(explicit);
    const manifest = readToml(path);
    if (!manifest) throw new Error(`Cargo manifest '${path}' was not found`);
    return { path, manifest };
  }
  for (let directory = dirname(entry); ; directory = dirname(directory)) {
    const path = join(directory, "Cargo.toml");
    const manifest = readToml(path);
    if (manifest) return { path, manifest };
    if (dirname(directory) === directory) return undefined;
  }
}

export function packageCargoProject(root) {
  const path = join(root, "Cargo.toml");
  const manifest = readToml(path);
  return manifest && { path, manifest };
}

export function cargoCrate(project, name, registrySources) {
  const dependencies = project?.manifest.dependencies ?? {};
  if (!Object.hasOwn(dependencies, name)) return undefined;
  const declared = dependencies[name];
  const spec = typeof declared === "string" ? { version: declared } : declared;
  if (spec.git || spec.registry || spec.workspace) {
    throw new Error(`Cargo dependency '${name}' requires a direct path or crates.io declaration for Jayess signature discovery`);
  }
  const directory = dirname(project.path);
  const packageName = spec.package ?? name;
  const location = {};
  for (const key of ["features", "default-features"]) {
    if (Object.hasOwn(spec, key)) location[key] = spec[key];
  }
  let source;
  if (spec.path) {
    location.path = resolve(directory, spec.path);
    if (spec.version) location.version = spec.version;
    source = location.path;
  } else {
    const locks = readToml(join(directory, "Cargo.lock"))?.package ?? [];
    const versions = new Set(locks.filter((item) => item.name === packageName && item.source?.startsWith("registry+"))
      .map((item) => item.version));
    const exact = /^=\s*(\d+\.\d+\.\d+(?:-[\w.-]+)?)$/u.exec(spec.version ?? "")?.[1];
    const version = exact ?? (versions.size === 1 ? [...versions][0] : undefined);
    if (typeof spec.version !== "string" || !spec.version.trim()) {
      throw new Error(`Cargo dependency '${name}' requires a registry version requirement`);
    }
    location.version = version ? `=${version}` : spec.version;
    const resolved = registrySources?.get(registrySourceKey(packageName, location.version));
    source = resolved?.directory ?? (version && cachedSource(packageName, version));
    if (!source) throw new MissingRegistrySource(packageName, version, location);
    if (resolved) location.version = `=${resolved.version}`;
  }
  const crate = readToml(join(source, "Cargo.toml"));
  if (!crate) throw new Error(`Cargo.toml is missing for dependency '${name}' at '${source}'`);
  const library = resolve(source, crate.lib?.path ?? "src/lib.rs");
  return { packageName: crate.package?.name ?? packageName, location,
    signatures: rustExports(readFileSync(library, "utf8"), { loadModule: rustModuleFileLoader(library) }) };
}

function cachedSource(name, version) {
  const cache = join(process.env.CARGO_HOME || join(homedir(), ".cargo"), "registry", "src");
  let indexes;
  try {
    indexes = readdirSync(cache).filter((id) => /^(?:index\.crates\.io|github\.com)-/u.test(id));
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
  const matches = indexes.map((id) => join(cache, id, `${name}-${version}`))
    .filter((directory) => readToml(join(directory, "Cargo.toml"))?.package?.version === version);
  if (matches.length > 1) throw new Error(`Multiple Cargo sources found for '${name} ${version}'`);
  return matches[0];
}
