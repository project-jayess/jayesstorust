import { quotedString, stringLiteral } from "./value-types.js";
import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { isMarkupChildCollection } from "../semantic/check-scene-markup.js";
import { iterationPlan } from "../semantic/check-iteration.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { matchUnion } from "./emit-union.js";

export function emitSceneMarkup({ parts }, emitExpression) {
  if (parts.length === 1) return stringLiteral(parts[0]);
  const code = parts.map((part) => {
    if (typeof part === "string") return `xml.push_str(${quotedString(part)});`;
    return appendValue(emitExpression(part.expression, false), part.expression.type, part.context === "attribute");
  }).join("\n");
  return `{ let mut xml = String::new(); ${code} std::rc::Rc::<str>::from(xml) }`;
}

function appendValue(value, type, attribute = false) {
  if (isNullableType(type)) {
    return `if let Some(child) = ${value} { ${appendValue("child", type.inner, attribute)} }`;
  }
  if (isUnionType(type)) {
    return `${matchUnion(value, type, "child", (binding, member) => `{ ${appendValue(binding, member, attribute)} }`)};`;
  }
  if (type === "null") return `let _ = ${value};`;
  if (type === "markup") return `xml.push_str(&(${value}));`;
  if (isMarkupChildCollection(type)) {
    const { iteration, element } = iterationPlan("of", type);
    const items = emitValueIterator("children", iteration, element);
    return `let children = ${value}; for child in ${items} { ${appendValue("child", element)} }`;
  }
  const spaces = attribute ? `.replace('\\r', "&#13;").replace('\\n', "&#10;").replace('\\t', "&#9;")` : "";
  return `let value = (${value}).to_string();
    xml.push_str(&value.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
      .replace('"', "&quot;").replace('\\'', "&apos;")${spaces});`;
}
