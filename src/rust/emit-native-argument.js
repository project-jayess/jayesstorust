import { isSharedType } from "../semantic/value-types.js";
import { quotedString } from "./value-types.js";
import { convertValue, matchUnion } from "./emit-union.js";

export function emitNativeArgument(arg, projection, emitExpression) {
  return emitProjection(emitExpression(arg, false), arg.type, projection, emitExpression);
}

function emitProjection(code, type, projection, emitExpression) {
  if (!projection) return code;
  if (projection.kind === "sceneMarkup") {
    const wrap = (value, member) => member === "interactiveMarkup" ? value
      : `crate::jayess_scene_bindings::Markup::plain(${value})`;
    return type.kind === "union" ? matchUnion(code, type, "markup", wrap) : wrap(code, type);
  }
  if (projection.kind === "convert") return convertValue(code, type, projection.target);
  if (projection.kind === "defaults") {
    const fields = projection.fields.map((field) => `${emitFallback(field, emitExpression)},`);
    return `{ let _ = ${code}; (${fields.join(" ")}) }`;
  }
  if (projection.kind === "variants") {
    return matchUnion(code, type, "item", (value, member) =>
      emitProjection(value, member, projection.members[type.members.indexOf(member)], emitExpression));
  }
  if (projection.kind === "items" && !projection.fields) {
    const items = type.kind === "vector" ? "source.borrow()" : "source";
    const item = emitProjection("(*item).clone()", type.element, projection.element, emitExpression);
    return `{ let source = ${code}; let items = ${items}.iter().map(|item| ${item}).collect::<Vec<_>>(); items }`;
  }
  const field = (position) => {
    const clone = isSharedType(type.fields[position][1]) ? ".clone()" : "";
    return `fields.${position}${clone}`;
  };
  if (["items", "entries"].includes(projection.kind) && projection.fields.length === 0) {
    return `{ let _ = ${code}; vec![] }`;
  }
  if (projection.kind === "items") {
    const items = projection.fields.map((item, index) =>
      emitProjection(field(index), type.fields[index][1], item, emitExpression));
    return `{ let source = ${code}; let fields = source.borrow(); vec![${items.join(", ")}] }`;
  }
  const projected = projection.kind === "entries"
    ? `vec![${projection.fields.map(({ key, position, wrapper, projection: entryProjection }) => {
      const value = emitProjection(field(position), type.fields[position][1], entryProjection, emitExpression);
      return `(${quotedString(key)}, ${wrapper ? `${wrapper}(${value})` : value})`;
    }).join(", ")}]`
    : `(${projection.fields.map((entry) => {
      const { position, projection } = entry;
      const value = position === undefined
        ? emitFallback(entry, emitExpression)
        : emitProjection(field(position), type.fields[position][1], projection, emitExpression);
      return `${value},`;
    }).join(" ")})`;
  return `{ let record = ${code}; let fields = record.borrow(); ${projected} }`;
}

function emitFallback({ fallback, projection }, emitExpression) {
  return emitProjection(emitExpression(fallback, false), fallback.kind, projection, emitExpression);
}
