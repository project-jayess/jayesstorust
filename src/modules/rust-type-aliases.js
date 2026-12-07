import { normalizeRustArrayLengths } from "./rust-length-expression.js";
import { rustRootDeclarations } from "./rust-root-declarations.js";
import { rustTypeBoundaries } from "./rust-type-boundaries.js";
import { rustAliasArguments, rustAliasParameters, substituteRustAlias } from "./rust-alias-parameters.js";
import { rustAliasValue, rustAliasValues } from "./rust-alias-values.js";
import { rustAliasExpansion } from "./rust-alias-expansion.js";
import { rustItemPathPattern } from "./rust-scoped-path.js";
import { unresolvedRustItem } from "./rust-signature-imports.js";

const maxExpandedLength = 64 * 1024;

export function rustTypeAliases(source, resolveConstant, findItem) {
  const definitions = new Map();
  for (const { text, unconditional } of rustRootDeclarations(source, "type")) {
    const declaration = /^\s+([A-Za-z_]\w*)\s*/u.exec(text);
    if (!declaration) continue;
    const [, name] = declaration;
    const suffix = text.slice(declaration[0].length);
    const generics = rustAliasArguments(suffix);
    const equals = generics && /^\s*=\s*/u.exec(suffix.slice(generics.end));
    const parameters = equals && rustAliasParameters(generics.values);
    const rhs = parameters && unconditional && !definitions.has(name)
      ? aliasBody(suffix.slice(generics.end + equals[0].length)) : undefined;
    definitions.set(name, rhs && parameters ? { rhs, parameters } : undefined);
  }

  const scope = { resolve, lower, resolveConstant };
  function resolve(name, argumentsList, depth, state, caller = scope) {
    const { resolved, active } = state.cache(definitions);
    const alias = definitions.get(name);
    if (!alias || active.has(name)) return undefined;
    const { parameters } = alias;
    function readDefault(fallback, kind, earlier) {
      const value = substituteRustAlias(fallback, parameters, earlier, maxExpandedLength);
      if (value === undefined) return undefined;
      active.add(name);
      const result = rustAliasValue(value, kind, scope, depth, state);
      active.delete(name);
      return result;
    }
    const values = rustAliasValues(parameters, argumentsList,
      (value, kind) => rustAliasValue(value, kind, caller, depth, state), readDefault);
    if (!values) return undefined;

    const key = JSON.stringify([name, values]);
    if (resolved.has(key)) return resolved.get(key);
    const body = substituteRustAlias(alias.rhs, parameters, values, maxExpandedLength);
    if (body === undefined) return undefined;
    active.add(name);
    const expanded = lower(body, depth + 1, state);
    active.delete(name);
    if (expanded !== undefined) resolved.set(key, expanded);
    return expanded;
  }

  function lower(type, depth, state) {
    if (depth >= 64) return undefined;
    const lengths = normalizeRustArrayLengths(type, resolveConstant);
    const names = new RegExp(String.raw`(?<![\w'])\b${rustItemPathPattern}\b(?!\s*(?:::|=))`, "gu");
    const chunks = [];
    let cursor = 0;
    let size = lengths.length;
    for (let match; (match = names.exec(lengths));) {
      const [original] = match;
      if (lengths.slice(0, match.index).trimEnd().endsWith("::")) continue;
      const item = findItem(original, "type");
      if (item === unresolvedRustItem) return undefined;
      if (!item) continue;
      let replacement = item.standardPath;
      let end = names.lastIndex;
      if (replacement === undefined) {
        const args = rustAliasArguments(lengths.slice(end));
        if (!args) return undefined;
        replacement = item.scope.resolve(item.name, args.values, depth, state, scope);
        end += args.end;
      }
      if (replacement === undefined) return undefined;
      size += replacement.length - (end - match.index);
      if (size > maxExpandedLength) return undefined;
      chunks.push(lengths.slice(cursor, match.index), replacement);
      cursor = names.lastIndex = end;
    }
    chunks.push(lengths.slice(cursor));
    return chunks.join("");
  }
  return {
    ...scope,
    definesAlias: (name) => definitions.has(name),
    expand(type) {
      const state = rustAliasExpansion();
      return state.restore(lower(type, 0, state), maxExpandedLength);
    },
  };
}

function aliasBody(source) {
  for (const { 0: token, index } of rustTypeBoundaries(source)) {
    if (token === ";" || token === "}") return token === ";" ? source.slice(0, index).trim() : undefined;
  }
}
