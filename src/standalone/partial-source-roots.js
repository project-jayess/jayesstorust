import { items, get, kind, asString } from "jayess:json";
import { join, mutable, pop, push } from "jayess:array";
import { dirname, resolve } from "jayess:path";
import { trim } from "jayess:string";

export function sourcePaths() {
  const paths = mutable([""]);
  pop(paths);
  return paths;
}

export function partialSourceRoots(options, pkg) {
  const direct = get(options, "dirs");
  const dirs = direct ?? get(pkg.settings, "dirs");
  const roots = sourcePaths();
  if (dirs === null) { return roots; }
  const label = direct !== null ? "dirs" : join([pkg.filename, ": jayess.dirs"], "");
  const error = join([label, " must be an array of nonempty directory paths"], "");
  if (kind(dirs) !== "array") { throw error; }
  const base = direct !== null ? resolve(".") : dirname(pkg.filename);
  for (const item of items(dirs)) {
    const path = asString(item) ?? "";
    if (trim(path) === "") { throw error; }
    push(roots, resolve(base, path));
  }
  return roots;
}
