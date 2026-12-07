import { quotedString, stringLiteral } from "./value-types.js";
import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { matchUnion } from "./emit-union.js";

export function emitSceneMarkup(parts, emitExpression) {
  if (parts.length === 1) return stringLiteral(parts[0]);
  const append = parts.map((part) => {
    if (typeof part === "string") return `xml.push_str(${quotedString(part)});`;
    return appendValue(emitExpression(part.expression, false), part.expression.type);
  });
  return `{ let mut xml = String::new(); ${append.join("\n")} std::rc::Rc::<str>::from(xml) }`;
}

function appendValue(value, type) {
  if (isNullableType(type)) {
    return `if let Some(child) = ${value} { ${appendValue("child", type.inner)} }`;
  }
  if (isUnionType(type)) {
    return `${matchUnion(value, type, "child", (binding, member) => `{ ${appendValue(binding, member)} }`)};`;
  }
  if (type === "null") return `let _ = ${value};`;
  if (type === "markup") return `xml.push_str(&(${value}));`;
  return `let value = (${value}).to_string();
    xml.push_str(&value.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
      .replace('"', "&quot;").replace('\\'', "&apos;"));`;
}
