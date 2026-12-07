import { rustRootDeclarations } from "./rust-root-declarations.js";
import { rustSourceTokens } from "./rust-source-tokens.js";

export function rustModuleDeclarations(source) {
  const modules = new Map();
  for (const { text, unconditional, attributes } of rustRootDeclarations(source, "mod")) {
    const declaration = /^\s+(?:r#)?([A-Za-z_]\w*)\s*([;{])/u.exec(text);
    if (!declaration) continue;
    const [, name, delimiter] = declaration;
    const path = delimiter === ";" && attributes.length === 1 ? modulePath(attributes[0]) : undefined;
    let module;
    if ((unconditional || path) && !modules.has(name)) {
      const body = delimiter === "{" ? moduleBody(text.slice(declaration[0].length)) : undefined;
      module = delimiter === ";" ? { external: true, path: path || undefined } : body === undefined ? undefined : { body };
    }
    modules.set(name, module);
  }
  return modules;
}

function modulePath(attribute) {
  return /^#\s*\[\s*path\s*=\s*"([^"\\:\u0000-\u001f]+)"\s*\]$/u.exec(attribute)?.[1];
}

function moduleBody(source) {
  const tokens = rustSourceTokens();
  let depth = 1;
  for (let match; (match = tokens.exec(source));) {
    const [token] = match;
    if (token === "{") depth++;
    if (token === "}" && --depth === 0) return source.slice(0, match.index);
  }
}
