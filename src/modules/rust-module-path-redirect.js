import { rustUseTarget } from "./rust-scoped-path.js";

export function redirectRustModulePath(path, loadScope, linksOf) {
  let scope = loadScope([]);
  for (let index = 0; index < path.length - 1; index++) {
    const prefix = path.slice(0, index);
    const part = path[index];
    const next = loadScope([...prefix, part]);
    if (next) {
      scope = next;
      continue;
    }
    const links = linksOf(scope);
    if (!links.has(part)) return undefined;
    const link = links.get(part);
    const suffix = path.slice(index + 1);
    if (link?.standard) return { standard: [...link.path, ...suffix] };
    const target = rustUseTarget(prefix, link);
    return target ? { path: [...target, ...suffix] } : null;
  }
}
