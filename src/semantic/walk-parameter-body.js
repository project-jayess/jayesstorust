import { declarationTargets } from "../ast/binding-targets.js";

export function walkParameterBody(body, inspect) {
  const seen = new WeakSet();
  function visit(node, shadowed, parent) {
    if (!node || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      const local = new Set(shadowed);
      for (const statement of node) {
        if (statement?.kind) for (const target of declarationTargets(statement)) local.add(target.name);
      }
      for (const child of node) visit(child, local, parent);
      return;
    }
    if (node.kind === "closure") return;
    inspect(node, shadowed, parent);
    for (const child of Object.values(node)) visit(child, shadowed, node);
  }
  visit(body, new Set());
}
