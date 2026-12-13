import { asString, get, items, kind, parse } from "jayess:json";
import { join, mutable, pop, push } from "jayess:array";
import { edgeError } from "./module-graph.js";
import { stringField } from "./json-fields.js";
import { nativeKind } from "./native-type.js";

export function readNativeSignature(declared, source, edge) {
  const parameters = get(declared, "parameters") ?? parse("null");
  if (kind(parameters) !== "array" || get(declared, "constants") !== null) {
    edgeError(source, edge.offset, join(["Invalid Rust signature for '", edge.imported, "'"], ""));
  }
  const types = mutable([""]);
  pop(types);
  const kinds = mutable([""]);
  pop(kinds);
  for (const parameter of items(parameters)) {
    const type = asString(parameter) ?? "";
    push(kinds, nativeKind(type, false, source, edge));
    push(types, type);
  }
  const result = stringField(declared, "result") ?? "";
  return { types, kinds, result, resultKind: nativeKind(result, true, source, edge) };
}
