import { join, mutable, push } from "jayess:array";
import { at, expect, fail, take } from "./cursor.js";
import { textValue, value } from "./rust-expression.js";
import { quote } from "./rust-text.js";

export function startsTemplate(item) {
  return item.kind === "templateLiteral" || item.kind === "templateHead";
}

function scalarKind(kind) {
  return kind === "" || kind === "string" || kind === "number" || kind === "boolean" || kind === "null";
}

export function readTemplate(syntax, read) {
  var segment = take(syntax);
  if (segment.kind === "templateLiteral") { return value(textValue(segment.text), "string"); }
  const parts = mutable(["{ let mut template = String::from(", quote(segment.text), "); "]);
  while (segment.kind !== "templateTail") {
    expect(syntax, "{");
    if (at(syntax, "}")) { fail(syntax, "Template interpolation requires an expression"); }
    const item = read();
    if (!at(syntax, "}")) { fail(syntax, "Expected '}' after template interpolation"); }
    if (!scalarKind(item.valueKind)) { fail(syntax, "Template interpolation requires a string, number, boolean, or null"); }
    take(syntax);
    segment = take(syntax);
    push(parts, join(["template.push_str(&runtime::scalar(&(", item.code, "))); template.push_str(",
      quote(segment.text), "); "], ""));
  }
  push(parts, "V::text(template) }");
  return value(join(parts, ""), "string");
}
