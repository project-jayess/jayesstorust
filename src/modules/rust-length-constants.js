import { rustLengthExpression } from "./rust-length-expression.js";
import { rustRootDeclarations } from "./rust-root-declarations.js";
import { unresolvedRustItem } from "./rust-signature-imports.js";

export function rustLengthConstants(source, findItem) {
  const expressions = new Map();
  for (const { text, unconditional } of rustRootDeclarations(source, "const")) {
    const declaration = /^\s+([A-Za-z_]\w*)\s*:\s*usize\s*=\s*([^;{}]+);/u.exec(text);
    if (declaration) {
      const [, name, expression] = declaration;
      expressions.set(name, unconditional && !expressions.has(name) ? expression : undefined);
    }
  }

  const resolved = new Map();
  const active = new Set();
  function resolve(name, depth = 0) {
    const item = findItem(name, "constant");
    if (!item || item === unresolvedRustItem) return undefined;
    return item.scope.constants.evaluate(item.name, depth);
  }
  function evaluate(name, depth) {
    if (depth >= 64) return undefined;
    if (resolved.has(name)) return resolved.get(name);
    const expression = expressions.get(name);
    if (!expression || active.has(name)) return undefined;
    active.add(name);
    const value = rustLengthExpression(expression, (reference) => resolve(reference, depth + 1));
    active.delete(name);
    // A depth-limited attempt may succeed later from a different entry point.
    if (value !== undefined) resolved.set(name, value);
    return value;
  }
  return { resolve, evaluate, defines: (name) => expressions.has(name) };
}
