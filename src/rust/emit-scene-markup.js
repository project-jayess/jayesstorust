import { quotedString, rustType, stringLiteral } from "./value-types.js";
import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { isMarkupChildCollection } from "../semantic/check-scene-markup.js";
import { iterationPlan } from "../semantic/check-iteration.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { matchUnion } from "./emit-union.js";

export function emitSceneMarkup({ parts, type }, emitExpression) {
  if (parts.length === 1) return stringLiteral(parts[0]);
  const registrations = [];
  const append = parts.map((part) => {
    if (typeof part === "string") return `xml.push_str(${quotedString(part)});`;
    const value = emitExpression(part.expression, false);
    const { handler, targetId, expression } = part;
    if (handler) {
      if (expression.type === "null") return `let _ = ${value};`;
      const callback = `listener_${handler.offset}`;
      const id = handler.target.offset === undefined ? stringLiteral(handler.target.value)
        : `id_${handler.target.offset}.clone()`;
      const binding = `bindings.push(crate::jayess_scene_bindings::Binding::new(
        ${id}, ${quotedString(handler.key)}, ${callback}));`;
      registrations.push(isNullableType(expression.type)
        ? `if let Some(${callback}) = ${callback} { ${binding} }` : binding);
      return `let ${callback} = ${value};`;
    }
    if (targetId !== undefined) {
      const id = `id_${targetId}`;
      return `let ${id} = ${value}; ${appendValue(id, expression.type, true)}`;
    }
    return appendValue(value, expression.type, part.context === "attribute");
  });
  const code = append.join("\n");
  if (type !== "interactiveMarkup") return `{ let mut xml = String::new(); ${code} std::rc::Rc::<str>::from(xml) }`;
  return `{ let mut xml = String::new(); let mut bindings = Vec::new();
    ${code} ${registrations.join("\n")}
    crate::jayess_scene_bindings::Markup::new(xml.into(), bindings) }`;
}

export function emitSceneListener({ callback, type }, emit) {
  const value = emit(callback, false);
  if (type === "null") return value;
  return isNullableType(type)
    ? `(${value}).map(|callback| ${adaptListener("callback", callback.type.inner, type.inner)})`
    : adaptListener(value, callback.type, type);
}

function adaptListener(value, actual, type) {
  const parameters = ["event", "surface"];
  const args = parameters.slice(0, actual.parameters.length);
  if (args.length === parameters.length) return value;
  return `{ let callback = ${value}; std::rc::Rc::new(move |event, surface| {
    let _ = (&event, &surface);
    callback(${args.join(", ")})
  }) as ${rustType(type)} }`;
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
  if (type === "interactiveMarkup") return `let child = ${value};
    xml.push_str(&child.xml); bindings.extend(child.bindings.iter().cloned());`;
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
