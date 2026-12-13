import { get, join, mutable, pop, push } from "jayess:array";
import { nodeFor } from "./shape-plan.js";
import { resolveShape } from "./resolve-shape.js";
import { quote } from "./rust-text.js";

function aggregateExample(plan, node, variant) {
  const entries = mutable([""]);
  pop(entries);
  var index = 0;
  for (const child of node.children) {
    const shape = encodeShape(plan, child);
    const code = shape === "" ? "runtime::ValueShape::Example" : shape;
    const key = get(node.keys, index);
    push(entries, key === null ? code : join(["(", quote(key), ", ", code, ")"], ""));
    index = index + 1;
  }
  return join(["runtime::ValueShape::", variant, "(&[", join(entries, ", "), "])"], "");
}

function encodeShape(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag === "union") { return aggregateExample(plan, node, "Alternatives"); }
  if (node.tag === "literal") { return aggregateExample(plan, node, node.kind === "record" ? "Record" : "Array"); }
  if (node.target !== "" && (node.kind === "class" || node.kind === "record")) {
    return join(["runtime::ValueShape::Class(", quote(node.kind), ", ", quote(node.target), ")"], "");
  }
  if (node.kind === "" || node.kind === "array" || node.kind === "sequence" ||
    node.kind === "dictionary" || node.kind === "record") { return ""; }
  return join(["runtime::ValueShape::Kind(", quote(node.kind), ")"], "");
}

export function emitShapeExamples(plan, layouts) {
  const parts = mutable(["static JAYESS_VALUE_SHAPES: &[Option<runtime::ValueShape>] = &[\n"]);
  for (const example of plan.examples) {
    const code = encodeShape(plan, resolveShape(plan, layouts, example));
    push(parts, code === "" ? "None,\n" : join(["Some(", code, "),\n"], ""));
  }
  push(parts, "];\n");
  return join(parts, "");
}
