import { readTextSync } from "jayess:fs";
import { asNumber, get, kind, parse } from "jayess:json";
import { includes, slice } from "jayess:string";
import { join } from "jayess:array";
import { nearestFile } from "./project-metadata.js";
import { edgeError } from "./module-graph.js";
import { readCrateLocation } from "./crate-location.js";
import { discoverCrateFunctions } from "./crate-discovery.js";
import { stringField } from "./json-fields.js";

function identifier(name, dash) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_";
  if (name === "" || !includes(letters, slice(name, 0, 1))) { return false; }
  const allowed = join([letters, "0123456789", dash ? "-" : ""], "");
  for (const character of name) { if (!includes(allowed, character)) { return false; } }
  return true;
}

export function loadLegacyCrates(entry) {
  const filename = nearestFile(entry, "jayess.json");
  if (filename === "") { return { filename, crates: parse("{}") }; }
  const manifest = parse(readTextSync(filename));
  const crates = get(manifest, "rustCrates") ?? parse("{}");
  if (kind(manifest) !== "object" || kind(crates) !== "object") {
    throw join([filename, ": rustCrates requires a settings object"], "");
  }
  return { filename, crates };
}

export function readCrate(name, definition, selected, buildDirectory, source, edge) {
  if (!identifier(name, true) || (kind(definition) !== "null" && kind(definition) !== "object")) {
    edgeError(source, edge.offset, join(["Invalid Rust crate declaration '", name, "'"], ""));
  }
  const location = readCrateLocation(name, definition, selected, source, edge);
  if (!identifier(location.packageName, true)) { edgeError(source, edge.offset, "Invalid Cargo package name"); }
  const signatures = get(definition, "signatures");
  const numbers = get(definition, "functions");
  const explicit = signatures ?? numbers;
  if (explicit === null) {
    return { location, functions: discoverCrateFunctions(location, selected.filename, buildDirectory, source, edge), typed: true };
  }
  if (kind(explicit) !== "object") { edgeError(source, edge.offset, "Rust crate needs a function signature map"); }
  return { location, functions: explicit, typed: signatures !== null };
}

export function nativeDeclaration(functions, source, edge) {
  const symbol = edge.imported;
  if (!identifier(symbol, false) || includes(" _ crate self Self super ", join([" ", symbol, " "], ""))) {
    edgeError(source, edge.offset, join(["Invalid Rust function name '", symbol, "'"], ""));
  }
  const declared = get(functions, symbol);
  if (declared === null) { edgeError(source, edge.offset, join(["Missing Rust signature for '", symbol, "'"], "")); }
  if (declared !== null && kind(declared) === "object") {
    const error = stringField(declared, "error");
    if (error !== null) {
      edgeError(source, edge.offset, join(["Cannot discover Rust signature for '", symbol, "': ", error], ""));
    }
  }
  return declared ?? parse("null");
}

export function numericArity(declared, source, edge) {
  const arity = asNumber(declared) ?? -1;
  if (arity < 0 || arity > 9007199254740991 || arity % 1 !== 0) {
    edgeError(source, edge.offset, join(["Invalid numeric Rust signature for '", edge.imported, "'"], ""));
  }
  return arity;
}
