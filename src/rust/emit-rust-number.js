import { emitThrow } from "./emit-exceptions.js";
import { isRustWideInteger, rustIntegerWrapper } from "../modules/rust-number-types.js";

const safeLimit = Number.MAX_SAFE_INTEGER;

export function emitRustNumberArgument(type, value, lifted, subject = `Rust ${type} argument`) {
  const wrapper = rustIntegerWrapper(type);
  if (wrapper) {
    const wrap = (source) => emitWrappedArgument(wrapper, emitRustNumberArgument(wrapper.integer, source, false));
    return lifted ? `${value}.map(|number| ${wrap("number")})` : wrap(value);
  }
  if (type === "f32") return lifted ? `${value}.map(|number| number as f32)` : `(${value}) as f32`;
  const wide = isRustWideInteger(type);
  const bound = (name) => wide ? `(${type}::${name} as f64)` : `f64::from(${type}::${name})`;
  const safe = wide ? ` && value.abs() <= ${safeLimit}.0_f64` : "";
  const requirement = wide ? "a safe integer in range" : "a whole number in range";
  const check = (source) => `{
    let value: f64 = ${source};
    if !((${bound("MIN")}..=${bound("MAX")}).contains(&value) && value.fract() == 0.0${safe}) {
      ${emitThrow(JSON.stringify(`${subject} requires ${requirement}`))}
    }
    value as ${type}
  }`;
  return lifted ? `${value}.map(|number| ${check("number")})` : check(value);
}

function emitWrappedArgument({ name, integer }, value) {
  const constructor = `std::num::${name}::<${integer}>`;
  if (name !== "NonZero") return `${constructor}(${value})`;
  return `${constructor}::new(${value}).unwrap_or_else(|| {
    ${emitThrow(`"Rust NonZero<${integer}> argument requires a nonzero integer"`)}
  })`;
}

export function emitRustNumberResult(type, value, subject = `Rust ${type} result`) {
  const wrapper = rustIntegerWrapper(type);
  if (wrapper) {
    const field = wrapper.name === "NonZero" ? "get()" : "0";
    return emitRustNumberResult(wrapper.integer, `(${value}).${field}`);
  }
  if (!isRustWideInteger(type)) return `f64::from(${value})`;
  const signed = type.startsWith("i");
  const comparison = signed ? "i128" : "u128";
  const range = signed ? `-${safeLimit}_i128..=${safeLimit}_i128` : `0..=${safeLimit}_u128`;
  return `{
    let integer = (${value}) as ${comparison};
    if !(${range}).contains(&integer) {
      ${emitThrow(JSON.stringify(`${subject} is outside the Jayess safe integer range`))}
    }
    integer as f64
  }`;
}
