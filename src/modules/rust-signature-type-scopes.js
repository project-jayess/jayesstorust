import { rustLengthConstants } from "./rust-length-constants.js";
import { rustTypeAliases } from "./rust-type-aliases.js";
import { resolveRustSignatureItem, rustSignatureImports } from "./rust-signature-imports.js";

export function rustSignatureTypeScopes(loadSource) {
  const scopes = new Map();
  function loadTypes(path) {
    const key = path.join("::");
    if (scopes.has(key)) return scopes.get(key);
    const source = loadSource(path);
    if (source === undefined) return undefined;
    const findItem = (reference, kind) => resolveRustSignatureItem(reference, path, kind, loadTypes);
    const constants = rustLengthConstants(source, findItem);
    const types = {
      ...rustTypeAliases(source, constants.resolve, findItem),
      constants,
      imports: rustSignatureImports(source),
    };
    scopes.set(key, types);
    return types;
  }
  return loadTypes;
}
