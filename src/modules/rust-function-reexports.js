import { rustRootDeclarations } from "./rust-root-declarations.js";
import { rustRootUseTree } from "./rust-use-tree.js";
import { rustUseTarget } from "./rust-scoped-path.js";
import { redirectRustModulePath } from "./rust-module-path-redirect.js";

const ambiguous = Symbol("ambiguous Rust function");
const unsupported = Symbol("unsupported Rust function");

export function rustFunctionReexports(source) {
  const links = new Map();
  const globs = [];
  for (const declaration of rustRootDeclarations(source, "use")) {
    for (const entry of rustRootUseTree(declaration.text)) {
      if (entry.glob) {
        if (declaration.unconditional && declaration.public) globs.push(entry);
        continue;
      }
      const link = declaration.unconditional && !links.has(entry.alias)
        ? { ...entry, public: declaration.public } : undefined;
      links.set(entry.alias, link);
    }
  }
  return { links, globs };
}

export function resolveRustFunctionExports(root, loadScope) {
  const exports = new Map([...root.definitions].filter(([, signature]) => signature));
  for (const name of publicNames([], loadScope)) {
    if (exports.has(name)) continue;
    const signature = findSignature([name], loadScope);
    if (signature && signature !== ambiguous && signature !== unsupported) exports.set(name, signature);
  }
  return Object.fromEntries(exports);
}

function findSignature(path, loadScope, seen = new Set(), budget = { remaining: 4096 }) {
  while (path.length) {
    if (--budget.remaining < 0) return ambiguous;
    const key = path.join("::");
    if (seen.has(key) || seen.size >= 128) return undefined;
    seen.add(key);
    const scopePath = path.slice(0, -1);
    const scope = loadScope(scopePath);
    if (!scope) {
      path = redirectModule(path, loadScope);
      continue;
    }
    const name = path.at(-1);
    if (scope.definitions.has(name)) return scope.definitions.get(name) ?? unsupported;
    if (!scope.reexports.links.has(name)) {
      return findGlobSignature(scopePath, scope, name, loadScope, seen, budget);
    }
    const link = scope.reexports.links.get(name);
    path = link?.public ? rustUseTarget(scopePath, link) ?? [] : [];
  }
}

function redirectModule(path, loadScope) {
  return redirectRustModulePath(path, loadScope, (scope) => scope.reexports.links)?.path ?? [];
}

function findGlobSignature(scopePath, scope, name, loadScope, seen, budget) {
  let signature;
  for (const glob of scope.reexports.globs) {
    const target = rustUseTarget(scopePath, glob);
    if (!target) continue;
    const candidate = findSignature([...target, name], loadScope, new Set(seen), budget);
    if (!candidate) continue;
    if (candidate === ambiguous || (signature && signature !== candidate)) return ambiguous;
    signature = candidate;
  }
  return signature;
}

function publicNames(path, loadScope, visited = new Set(), names = new Set()) {
  const key = path.join("::");
  if (visited.has(key) || visited.size >= 256) return names;
  visited.add(key);
  const scope = loadScope(path);
  if (!scope) {
    const redirected = redirectModule([...path, ""], loadScope);
    if (redirected.length) publicNames(redirected.slice(0, -1), loadScope, visited, names);
    return names;
  }
  for (const name of scope.definitions.keys()) names.add(name);
  for (const [name, link] of scope.reexports.links) if (link?.public) names.add(name);
  for (const glob of scope.reexports.globs) {
    const target = rustUseTarget(path, glob);
    if (target) publicNames(target, loadScope, visited, names);
  }
  return names;
}

