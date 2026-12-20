import { isSharedType } from "../semantic/value-types.js";
import { quotedString } from "./value-types.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitAggregate } from "./emit-object.js";

export function emitNativeArgument(arg, projection, emitExpression) {
  return emitProjection(emitExpression(arg, false), arg.type, projection, emitExpression);
}

function emitProjection(code, type, projection, emitExpression) {
  if (!projection) return code;
  if (projection.kind === "wrappedEntry") return `${projection.wrapper}(${code})`;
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
  if (projection.kind === "entries") {
    const entries = projection.fields.map(({ key, position, projection: entryProjection }) => {
      const value = emitProjection(field(position), type.fields[position][1], entryProjection, emitExpression);
      return `(${quotedString(key)}, ${value})`;
    });
    return `{ let record = ${code}; let fields = record.borrow(); vec![${entries.join(", ")}] }`;
  }
  const values = projection.fields.map((entry) => {
    const { position, projection } = entry;
    return position === undefined ? emitFallback(entry, emitExpression)
      : emitProjection(field(position), type.fields[position][1], projection, emitExpression);
  });
  const result = projection.kind === "record" ? emitAggregate(values) : `(${values.map((value) => `${value},`).join(" ")})`;
  return `{ let record = ${code}; let fields = record.borrow(); ${result} }`;
}

function emitFallback({ fallback, projection }, emitExpression) {
  return emitProjection(emitExpression(fallback, false), fallback.kind, projection, emitExpression);
}
