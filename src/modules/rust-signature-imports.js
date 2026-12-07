import { rustRootDeclarations } from "./rust-root-declarations.js";
import { rustRootUseTree } from "./rust-use-tree.js";
import { rustScopedItem, rustUseTarget } from "./rust-scoped-path.js";
import { redirectRustModulePath } from "./rust-module-path-redirect.js";
import { rustModuleDeclarations } from "./rust-module-declarations.js";

export const unresolvedRustItem = Symbol("unresolved Rust signature item");

export function rustSignatureImports(source) {
  const imports = new Map();
  for (const declaration of rustRootDeclarations(source, "use")) {
    for (const item of rustRootUseTree(declaration.text, { includeStandard: true })) {
      if (item.glob) continue;
      imports.set(item.alias, declaration.unconditional && !imports.has(item.alias) ? item : undefined);
    }
  }
  let modules;
  for (const [alias, link] of imports) {
    if (!link?.standard || link.externRoot) continue;
    modules ??= rustModuleDeclarations(source);
    const root = link.path[0];
    if (modules.has(root) || root !== alias && imports.has(root)) {
      imports.set(alias, { ...link, standard: false });
    }
  }
  return imports;
}

export function resolveRustSignatureItem(reference, path, kind, loadTypes) {
  const qualified = reference.includes("::");
  let explicit = /^(?:crate|self|super)\s*::/u.test(reference);
  let item = rustScopedItem(reference, path);
  const seen = new Set();
  while (item && seen.size < 64) {
    const fullPath = [...item.path, item.name];
    const key = fullPath.join("::");
    if (seen.has(key)) break;
    seen.add(key);
    const scope = loadTypes(item.path);
    if (!scope) {
      const redirected = redirectRustModulePath(fullPath, loadTypes, (module) => module.imports);
      if (redirected === undefined) break;
      if (redirected?.standard) return standardItem(redirected.standard, kind);
      explicit = true;
      item = splitItemPath(redirected?.path);
      continue;
    }
    explicit ||= qualified;
    const defines = kind === "type" ? scope.definesAlias : scope.constants.defines;
    if (defines(item.name)) return { scope, name: item.name };
    if (!scope.imports.has(item.name)) {
      // A value-only import does not shadow an unqualified prelude type.
      if (!qualified && kind === "type" && scope.constants.defines(item.name)) return undefined;
      break;
    }
    explicit = true;
    const link = scope.imports.get(item.name);
    if (link?.standard) return standardItem(link.path, kind);
    const target = rustUseTarget(item.path, link);
    item = splitItemPath(target);
  }
  return explicit ? unresolvedRustItem : undefined;
}

function standardItem(path, kind) {
  return kind === "type" ? { standardPath: path.join("::") } : unresolvedRustItem;
}

function splitItemPath(path) {
  return path && { path: path.slice(0, -1), name: path.at(-1) };
}
