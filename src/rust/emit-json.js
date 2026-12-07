import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitJsonAggregate } from "./emit-json-aggregate.js";
import { matchUnion } from "./emit-union.js";
import { emitJsonSpacing } from "./emit-json-spacing.js";

const writer = String.raw`
  let mut output = String::new();
  let quote = |value: &str, output: &mut String| {
    use std::fmt::Write as _;
    output.push('"');
    for ch in value.chars() {
      match ch {
        '"' => output.push_str("\\\""),
        '\\' => output.push_str("\\\\"),
        ch if ch <= '\u{1f}' => write!(output, "\\u{:04x}", ch as u32).unwrap(),
        ch => output.push(ch),
      }
    }
    output.push('"');
  };
  let key_prefix = |key: &str, depth, first: &mut bool, output: &mut String| {
    prefix(depth, first, output);
    quote(key, output);
    output.push(':');
    if indent != 0 { output.push(' '); }
  };
`;

function emitValue(type, value, depth = 0) {
  if (isNullableType(type)) {
    return `match ${value} {
      Some(item) => { ${emitValue(type.inner, "item", depth)} },
      None => output.push_str("null"),
    }`;
  }
  if (isUnionType(type)) {
    return `${matchUnion(value, type, "item", (item, member) => `{ ${emitValue(member, item, depth)} }`)};`;
  }
  if (type === "null") return `let _ = ${value}; output.push_str("null");`;
  if (type === "string") return `quote(&${value}, &mut output);`;
  if (type === "boolean") return `output.push_str(if ${value} { "true" } else { "false" });`;
  if (type === "jsonValue") return `crate::_jayess_write_json(&${value}, ${depth}, &mut output, &quote, &key_prefix, &prefix, &close);`;
  if (type === "number") return `let number: f64 = ${value};
    if !number.is_finite() { ${emitThrow('"JSON cannot serialize a non-finite number"')} }
    output.push_str(&number.to_string());`;
  return `{ let value = ${value}; ${emitJsonAggregate(type, "value", depth, (field, code) =>
    emitValue(field, code, depth + 1))} }`;
}

export function emitJson(value, type, { level, indent = "0.0_f64" } = {}) {
  const log = level !== undefined;
  return `{
    ${log ? `let level = ${level};` : ""}
    let value = ${value};
    ${emitJsonSpacing(indent)}
    ${writer}
    ${log ? 'output.push_str("{\\"level\\":"); quote(&level, &mut output); output.push_str(",\\"value\\":");' : ""}
    ${emitValue(type, "value")}
    ${log ? "output.push('}');" : ""}
    std::rc::Rc::<str>::from(output)
  }`;
}
