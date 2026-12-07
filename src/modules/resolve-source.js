import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";

const extensions = [".js", ".jayess", ".mjs"];

function sourceFile(path) {
  const candidates = extname(path) ? [path] : [path, ...extensions.map((extension) => path + extension)];
  for (const candidate of candidates) {
    if (extensions.includes(extname(candidate)) && statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
      return realpathSync(candidate);
    }
  }
}

function packageTarget(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of ["jayess", "import", "default"]) {
      const target = packageTarget(value[key]);
      if (target) return target;
    }
  }
}

function resolvePackage(importer, specifier) {
  const match = /^(@[\w.-]+\/[\w.-]+|[\w-][\w.-]*)(?:\/(.+))?$/u.exec(specifier);
  if (!match || specifier.split("/").some((segment) => segment === "." || segment === "..")) {
    throw new Error(`Unsupported module specifier '${specifier}'`);
  }
  const [, name, subpath] = match;
  let directory = dirname(importer);
  while (true) {
    const root = join(directory, "node_modules", name);
    const metadata = join(root, "package.json");
    if (existsSync(metadata)) {
      const pkg = JSON.parse(readFileSync(metadata, "utf8"));
      let target;
      if (pkg.exports !== undefined) {
        const key = subpath ? `./${subpath}` : ".";
        const value = Object.hasOwn(pkg.exports ?? {}, key)
          ? pkg.exports[key]
          : !subpath && pkg.exports;
        target = packageTarget(value);
        if (!target?.startsWith("./")) throw new Error(`Package '${name}' has no supported export '${key}'`);
      } else {
        target = subpath || pkg.jayess || pkg.main || "index.js";
      }
      if (typeof target !== "string") throw new Error(`Invalid entry point for package '${name}'`);
      const path = resolve(root, target);
      const local = relative(root, path);
      if (isAbsolute(local) || local === ".." || local.startsWith(`..${sep}`)) {
        throw new Error(`Package '${name}' entry escapes the package directory`);
      }
      const filename = sourceFile(path);
      if (filename) return { filename, packageRoot: realpathSync(root) };
      return undefined;
    }
    const parent = dirname(directory);
    if (parent === directory) return;
    directory = parent;
  }
}

export function resolveSource(importer, specifier, packageRoot) {
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    const filename = sourceFile(resolve(dirname(importer), specifier));
    if (filename) {
      const local = packageRoot && relative(packageRoot, filename);
      const inside = local && !isAbsolute(local) && local !== ".." && !local.startsWith(`..${sep}`);
      return { filename, packageRoot: inside ? packageRoot : undefined };
    }
  } else {
    const resolved = resolvePackage(importer, specifier);
    if (resolved) return resolved;
  }
  throw new Error(`Cannot resolve Jayess module '${specifier}'`);
}
