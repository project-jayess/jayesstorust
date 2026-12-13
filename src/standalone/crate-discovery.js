import { registry_signatures, rust_signatures } from "rust:jayess_source_signatures";
import { get, kind, parse, stringify } from "jayess:json";
import { join } from "jayess:array";
import { edgeError } from "./module-graph.js";
import { stringField } from "./json-fields.js";

export function discoverCrateFunctions(location, manifest, buildDirectory, source, edge) {
  const discovered = parse(location.path === ""
    ? registry_signatures(location.packageName, location.version, manifest, buildDirectory,
        stringify(location.features), location.defaultFeatures)
    : rust_signatures(location.path));
  const functions = get(discovered, "functions");
  if (functions === null || kind(functions) !== "object") {
    const error = stringField(discovered, "error") ?? "Invalid Rust source description";
    edgeError(source, edge.offset, join(["Cannot discover Rust signatures: ", error], ""));
  }
  if (location.path === "") {
    const version = stringField(discovered, "version") ?? "";
    location.version = join(["=", version], "");
  }
  return functions ?? parse("{}");
}
