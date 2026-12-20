import { statSync, realPathSync } from "jayess:fs";
import { asBoolean, asString, get, items, kind } from "jayess:json";
import { dirname, join as pathJoin, resolve } from "jayess:path";
import { join } from "jayess:array";
import { stringField } from "./json-fields.js";
import { edgeError } from "./module-graph.js";
import { findCargoDependency } from "./cargo-catalog.js";
import { addFeature, featureList } from "./cargo-dependencies.js";

export function selectCrateLocation(catalog, root, name, configured) {
  const settings = configured.definition;
  if (kind(settings) !== "null" && (kind(settings) !== "object" || (stringField(settings, "path") ?? "") !== "" ||
      (stringField(settings, "version") ?? "") !== "")) {
    return { filename: configured.filename, directory: configured.directory, definition: settings, fromCargo: false };
  }
  const cargo = findCargoDependency(catalog, root, name);
  return { filename: cargo.filename, directory: dirname(cargo.filename), definition: cargo.definition, fromCargo: true };
}

function locationFeatures(definition, source, edge) {
  const features = featureList();
  const declared = get(definition, "features");
  if (declared !== null) {
    if (kind(declared) !== "array") { edgeError(source, edge.offset, "Cargo features must be a list of names"); }
    for (const entry of items(declared)) {
      const feature = asString(entry) ?? "";
      if (feature === "") { edgeError(source, edge.offset, "Cargo feature names must be nonempty strings"); }
      addFeature(features, feature);
    }
  }
  return features;
}

export function readCrateLocation(name, settings, selected, source, edge) {
  const definition = selected.definition;
  if (kind(definition) === "null") {
    edgeError(source, edge.offset, join(["Rust crate '", name, "' needs a path or version in its settings or Cargo.toml"], ""));
  }
  if (selected.fromCargo && (get(definition, "git") !== null || get(definition, "registry") !== null ||
      get(definition, "workspace") !== null)) {
    edgeError(source, edge.offset, "Standalone Cargo dependencies require a local path or crates.io version");
  }
  const packageName = stringField(settings, "packageName") ?? stringField(definition, "package") ?? name;
  const local = stringField(definition, "path") ?? "";
  const version = kind(definition) === "string" ? (asString(definition) ?? "") : (stringField(definition, "version") ?? "");
  if ((local === "" && version === "") || (!selected.fromCargo && local !== "" && version !== "")) {
    edgeError(source, edge.offset, "Rust crate needs a path or version");
  }
  var path = "";
  if (local !== "") {
    const requested = resolve(selected.directory, local);
    if (!statSync(pathJoin(requested, "Cargo.toml")).isFile) {
      edgeError(source, edge.offset, join(["Cargo.toml is missing for Rust crate '", name, "'"], ""));
    }
    path = realPathSync(requested);
  }
  const defaultSetting = get(definition, "default-features");
  const defaultFeatures = defaultSetting === null ? true : asBoolean(defaultSetting);
  if (defaultFeatures === null) { edgeError(source, edge.offset, "Cargo default-features must be a boolean"); }
  return { packageName, path, version, defaultFeatures: defaultFeatures ?? true,
    features: locationFeatures(definition, source, edge) };
}
