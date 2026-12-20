import { asBoolean, asString, get, kind, parse, stringify } from "jayess:json";
import { join } from "jayess:array";

export function compilerOptions(options) {
  const value = parse(stringify(options));
  if (kind(value) !== "object") { throw "Compiler options require a record"; }
  return value;
}

export function optionValue(options, settings, name) {
  return get(options, name) ?? get(settings, name);
}

export function optionText(value, name, fallback) {
  if (value === null) { return fallback; }
  const text = asString(value);
  if (text === null) { throw join([name, " must be a string"], ""); }
  return text ?? fallback;
}

export function optionBoolean(value, name, fallback) {
  if (value === null) { return fallback; }
  const boolean = asBoolean(value);
  if (boolean === null) { throw join([name, " must be a boolean"], ""); }
  return boolean ?? fallback;
}
