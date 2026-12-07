export const rustItemPathPattern = String.raw`[A-Za-z_]\w*(?:\s*::\s*[A-Za-z_]\w*)*`;

export function rustScopedItem(reference, scope) {
  const parts = reference.split(/\s*::\s*/u);
  const prefix = parts.shift();
  const name = parts.pop();
  if (!name) return { path: scope, name: prefix };
  if (prefix === "crate") return { path: parts, name };
  if (prefix === "self") return { path: [...scope, ...parts], name };
  if (prefix !== "super") return { path: [...scope, prefix, ...parts], name };
  let parents = 1;
  while (parts[parents - 1] === "super") parents++;
  if (parents > scope.length) return undefined;
  return { path: [...scope.slice(0, scope.length - parents), ...parts.slice(parents - 1)], name };
}

export function rustUseTarget(scope, item) {
  if (!item || item.standard || item.parents > scope.length) return undefined;
  const base = item.absolute ? [] : scope.slice(0, scope.length - item.parents);
  return [...base, ...item.path];
}
