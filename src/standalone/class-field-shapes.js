import { get, join, length, mutable, pop, push } from "jayess:array";
import { inheritedFieldMessage, setClassFieldKind } from "./class-layout.js";
import { failAt } from "./diagnostic.js";
import { expressionShape } from "./shape-plan.js";
import { commonShapeKind } from "./shape-validation.js";
import { resolveShape } from "./resolve-shape.js";
import { quote } from "./rust-text.js";

export function classFieldShapes() {
  const fields = mutable([{ target: "", filename: "", line: 0, column: 0, offset: 0, shape: -1,
    declared: "", resolved: "" }]);
  pop(fields);
  return fields;
}

export function rememberFieldShape(plan, module, member, layout, value) {
  const index = length(plan.fields);
  const token = get(module.tokens, member.offset);
  if (token === null) { throw "Missing class field declaration"; }
  push(plan.fields, { target: layout.target, filename: module.filename, line: token.line, column: token.column,
    offset: member.offset, shape: expressionShape(plan, value), declared: value.valueKind, resolved: "" });
  return join(["JAYESS_CLASS_FIELD_KINDS[", index, "]"], "");
}

export function emitFieldKinds(plan, layouts) {
  var pending = true;
  while (pending) {
    pending = false;
    for (const field of plan.fields) {
      const inferred = field.declared === "" ? commonShapeKind(plan, resolveShape(plan, layouts, field.shape)) : field.declared;
      for (const layout of layouts) {
        if (layout.target !== field.target) { continue; }
        const effective = setClassFieldKind(layouts, layout, field.offset, inferred);
        if (effective.conflict !== "") { failAt(field.filename, field.line, field.column, inheritedFieldMessage(effective.conflict)); }
        field.resolved = effective.kind;
        pending = pending || effective.changed;
        break;
      }
    }
  }
  const parts = mutable(["static JAYESS_CLASS_FIELD_KINDS: &[&str] = &[\n"]);
  for (const field of plan.fields) { push(parts, join([quote(field.resolved), ",\n"], "")); }
  push(parts, "];\n");
  return join(parts, "");
}
