import { realpathSync, statSync } from "node:fs";
import { extname, isAbsolute, relative, sep } from "node:path";

const extensions = [".js", ".jayess", ".mjs"];

export function hasUnsupportedSourceExtension(path) {
  const extension = extname(path);
  return Boolean(extension) && !extensions.includes(extension);
}

export function sourceFile(path) {
  if (hasUnsupportedSourceExtension(path)) return undefined;
  const candidates = extname(path) ? [path] : extensions.map((extension) => path + extension);
  for (const candidate of candidates) {
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return realpathSync(candidate);
  }
}

export function isInside(directory, filename) {
  const local = relative(directory, filename);
  return !isAbsolute(local) && local !== ".." && !local.startsWith(`..${sep}`);
}
