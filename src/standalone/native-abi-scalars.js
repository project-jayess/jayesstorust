import { join, mutable } from "jayess:array";
import { indexOf, slice, startsWith, toUpper } from "jayess:string";
import { abiField, bufferLayout, declareLayout, isFixedInteger } from "./native-abi-layouts.js";

export function failExport(context, message) { throw join([context, message], ""); }

export function abiBuffer(base) { return base === "string" || base === "bytes"; }

export function abiScalarMatch(shape) {
  const base = shape.base;
  const variant = base === "number" ? "Number" : base === "boolean" ? "Bool" : base === "string" ? "Text" : "Bytes";
  const text = shape.integer ? join(["runtime::abi_matches_integer::<", base, ">(abi_value)"], "")
    : base === "null" ? "matches!(abi_value, V::Null)" : join(["matches!(abi_value, V::", variant, "(_))"], "");
  return shape.optional ? join(["(matches!(abi_value, V::Null) || ", text, ")"], "") : text;
}

export function readAbiScalar(layouts, descriptor, input, context, stored) {
  const marker = indexOf(descriptor, "?");
  const optional = marker >= 0 && slice(descriptor, marker) === "?";
  const base = optional ? slice(descriptor, 0, marker) : descriptor;
  const integer = isFixedInteger(base);
  if (!integer && base !== "number" && base !== "boolean" && !abiBuffer(base) && (base !== "null" || optional)) {
    failExport(context, join(["Unsupported standalone native ABI type '", descriptor, "'"], ""));
  }
  const primitive = base === "number" ? "f64" : base === "boolean" ? "u8"
    : base === "null" ? (input || stored ? "u8" : "()")
      : abiBuffer(base) ? bufferLayout(layouts, input) : base;
  var rust = primitive;
  if (optional) {
    const suffix = base === "number" ? "Number" : base === "boolean" ? "Boolean"
      : abiBuffer(base) ? slice(primitive, 6) : toUpper(base);
    rust = declareLayout(layouts, join(["JayessOptional", suffix], ""),
      mutable([abiField("present", "u8"), abiField("value", primitive)]));
  }
  return { base, integer, optional, rust };
}

function inputValue(shape, value) {
  if (shape.base === "number") { return join(["V::Number(", value, ")"], ""); }
  if (shape.base === "boolean") { return join(["V::Bool(", value, " != 0)"], ""); }
  if (shape.base === "null") { return "V::Null"; }
  if (shape.base === "string") {
    return join(["V::text(String::from_utf8_lossy(unsafe { jayess_read_buffer(&", value, ") }).as_ref())"], "");
  }
  if (shape.base === "bytes") {
    return join(["runtime::copied_bytes(unsafe { jayess_read_buffer(&", value, ") })"], "");
  }
  return startsWith(shape.base, "u") ? join(["runtime::native_unsigned(", value, " as u128)"], "")
    : join(["runtime::native_signed(", value, " as i128)"], "");
}

export function abiArgument(shape, value) {
  return shape.optional ? join(["if ", value, ".present != 0 { ",
    inputValue(shape, join([value, ".value"], "")), " } else { V::Null }"], "") : inputValue(shape, value);
}

function outputValue(shape, value) {
  if (shape.base === "number") { return join(["runtime::number(", value, ")"], ""); }
  if (shape.base === "boolean") { return join(["u8::from(runtime::native_bool(", value, "))"], ""); }
  if (shape.base === "null") {
    return join(["{ if !matches!(", value, ", V::Null) { runtime::fault(\"Expected a null native result\"); }",
      shape.rust === "()" ? "" : " 0u8", " }"], "");
  }
  if (shape.base === "string") {
    return join(["jayess_pending.stage(runtime::text(", value, ").as_bytes())"], "");
  }
  if (shape.base === "bytes") { return join(["jayess_pending.stage(&runtime::borrow_bytes(", value, "))"], ""); }
  return join([shape.base, "::try_from(runtime::native_integer(", value,
    ")).unwrap_or_else(|_| runtime::fault(\"C integer result is out of range for ", shape.base, "\"))"], "");
}

export function abiResult(shape, value) {
  return shape.optional ? join(["if matches!(", value, ", V::Null) { ", shape.rust,
    "::default() } else { ", shape.rust, " { present: 1, value: ", outputValue(shape, value), " } }"], "")
    : outputValue(shape, value);
}

export function disposeAbiValue(shape, value) {
  if (!abiBuffer(shape.base)) { return ""; }
  return shape.optional ? join(["if ", value, ".present != 0 { jayess_free_buffer(", value, ".value); }"], "")
    : join(["jayess_free_buffer(", value, ");"], "");
}
