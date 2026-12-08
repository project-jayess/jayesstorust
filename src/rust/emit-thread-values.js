import { isAggregateType, isNullableType, isUnionType } from "../semantic/value-types.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { emitAggregate, readField } from "./emit-object.js";
import { inject, matchUnion } from "./emit-union.js";
import { cancellationTokenType } from "./emit-cancellation.js";
import { emitBytesValue } from "./emit-byte-ranges.js";

const scalar = { null: "()", number: "f64", boolean: "bool", string: "String", bytes: "Vec<u8>" };

export function threadValueType(type) {
  if (type === "cancellationToken") return cancellationTokenType;
  if (type?.kind === "channel") {
    return `std::sync::Arc<(std::sync::Mutex<(bool, std::collections::VecDeque<${threadValueType(type.element)}>)>, std::sync::Condvar)>`;
  }
  if (isNullableType(type)) return `Option<${threadValueType(type.inner)}>`;
  if (isUnionType(type)) return type.members.map(threadValueType).reduceRight((tail, head) => `Result<${head}, ${tail}>`);
  if (isAggregateType(type)) return `(${storedFields(type).map(([, field]) => `${threadValueType(field)},`).join(" ")})`;
  if (type?.kind === "sequence") return `Vec<${threadValueType(type.element)}>`;
  return scalar[type];
}

export function threadValue(code, type, outbound) {
  const convert = (value, kind) => threadValue(value, kind, outbound);
  if (isNullableType(type)) return `(${code}).map(|item| ${convert("item", type.inner)})`;
  if (isUnionType(type)) {
    return matchUnion(code, type, "item", (value, member) =>
      inject(type.members.indexOf(member), type.members.length, convert(value, member)));
  }
  if (isAggregateType(type)) {
    const fields = storedFields(type).map(([, field], index) =>
      convert(outbound ? readField("value", { index, type: field }) : `value.${index}`, field));
    const result = outbound ? `(${fields.map((value) => `${value},`).join(" ")})` : emitAggregate(fields);
    return `{ let value = ${code}; ${result} }`;
  }
  if (type === "string") return outbound ? `(${code}).to_string()` : `std::rc::Rc::<str>::from(${code})`;
  if (type === "bytes") {
    return outbound ? `{ let bytes = ${code}; let copied = bytes.borrow().clone(); copied }` : emitBytesValue(code);
  }
  if (type?.kind === "sequence") {
    const items = `(${code}).${outbound ? "iter().cloned()" : "into_iter()"}`;
    const values = `${items}.map(|item| ${convert("item", type.element)}).collect::<Vec<_>>()`;
    return outbound ? values : `std::rc::Rc::new(${values})`;
  }
  return code;
}
