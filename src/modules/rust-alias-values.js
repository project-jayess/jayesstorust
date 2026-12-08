import { rustBracedLength } from "./rust-length-expression.js";
import { rustConstLength } from "./rust-const-length.js";
import { rustItemPathPattern } from "./rust-scoped-path.js";
import { rustConstParameter, rustConstParameterIndex } from "./rust-const-parameter.js";

const constName = new RegExp(String.raw`^${rustItemPathPattern}$`, "u");

export function rustAliasValues(parameters, argumentsList, read, readDefault) {
  const values = [];
  let cursor = 0;
  for (const { kind, fallback } of parameters) {
    const supplied = argumentsList[cursor];
    let value;
    if (kind === "lifetime" && !supplied?.startsWith("'")) {
      value = "'_";
    } else if (supplied !== undefined) {
      value = read(supplied, kind);
      cursor++;
    } else if (fallback !== undefined) {
      value = readDefault(fallback, kind, values);
    }
    if (value === undefined) return undefined;
    values.push(value);
  }
  return cursor === argumentsList.length ? values : undefined;
}

export function rustAliasValue(value, kind, scope, depth, state) {
  if (kind === "lifetime") return ["'_", "'static"].includes(value) ? value : undefined;
  if (kind === "const") {
    const parameter = rustConstParameterIndex(value);
    if (parameter !== undefined) return rustConstParameter(parameter);
    const constant = constName.test(value) ? value.replace(/\s/gu, "") : undefined;
    return rustConstLength(value) ?? (constant && scope.resolveConstant(constant))
      ?? rustBracedLength(value, scope.resolveConstant);
  }
  const expanded = value.startsWith("'") ? undefined : scope.lower(value, depth + 1, state);
  return expanded === undefined ? undefined : state.protect(expanded);
}
