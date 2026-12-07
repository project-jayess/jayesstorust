import { splitRustTypeList } from "./rust-tuple-types.js";
import { rustTypeBoundaries } from "./rust-type-boundaries.js";

export function rustAliasParameters(fields) {
  const parameters = fields.map(aliasParameter);
  if (parameters.includes(undefined) || new Set(parameters.map(({ name }) => name)).size !== parameters.length) {
    return undefined;
  }
  return parameters;
}

function aliasParameter(field) {
  let declaration = field;
  let fallback;
  for (const { 0: token, index } of rustTypeBoundaries(field)) {
    if (token !== "=") continue;
    declaration = field.slice(0, index).trim();
    fallback = field.slice(index + 1).trim();
    if (!fallback) return undefined;
    break;
  }
  const constant = /^const\s+([A-Za-z_]\w*)\s*:\s*usize$/u.exec(declaration);
  if (constant) return { name: constant[1], kind: "const", fallback };
  if (!/^'?[A-Za-z_]\w*$/u.test(declaration) || ["'static", "'_", "_"].includes(declaration)) return undefined;
  if (declaration.startsWith("'")) return fallback === undefined ? { name: declaration, kind: "lifetime" } : undefined;
  return { name: declaration, kind: "type", fallback };
}

export function rustAliasArguments(source) {
  const start = /^\s*</u.exec(source)?.[0].length;
  if (start === undefined) return { values: [], end: 0 };
  const argumentsText = source.slice(start);
  for (const { 0: token, index } of rustTypeBoundaries(argumentsText)) {
    if (token !== ">") continue;
    const values = splitRustTypeList(argumentsText.slice(0, index));
    return values ? { values, end: start + index + 1 } : undefined;
  }
}

export function substituteRustAlias(rhs, parameters, values, limit) {
  const bindings = new Map(values.map((value, index) => [parameters[index].name, value]));
  let size = rhs.length;
  const result = rhs.replace(/(?<![\w'])'?[A-Za-z_]\w*/gu, (name, offset) => {
    if (size > limit) return name;
    if (!bindings.has(name)) return name;
    if (!name.startsWith("'") && (rhs.slice(0, offset).trimEnd().endsWith("::") ||
      /^\s*(?:::|=)/u.test(rhs.slice(offset + name.length)))) return name;
    const replacement = bindings.get(name);
    size += replacement.length - name.length;
    return size > limit ? name : replacement;
  });
  return size > limit ? undefined : result;
}
