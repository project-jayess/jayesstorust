import { convertValue } from "./emit-union.js";
import { emitRustNumberArgument, emitRustNumberResult } from "./emit-rust-number.js";

function integerLayout({ optional, rustType }) {
  if (!optional) return { abiType: rustType };
  const abiType = `JayessOptional${rustType.toUpperCase()}`;
  return { abiType, declaration: { name: abiType, fields: [["present", "u8"], ["value", rustType]] } };
}

export function nativeIntegerParameter(integer, source) {
  const layout = integerLayout(integer);
  const convert = (value) => emitRustNumberResult(integer.rustType, value, `C ${integer.cType} parameter`);
  const input = integer.optional
    ? `if ${source}.present != 0 { Some(${convert(`${source}.value`)}) } else { None }`
    : convert(source);
  return { ...layout, parameter: `${source}: ${layout.abiType}`, input };
}

export function nativeIntegerResult(integer, source, sourceType) {
  const layout = integerLayout(integer);
  const convert = (value) => emitRustNumberArgument(integer.rustType, value, false, `C ${integer.cType} result`);
  const value = convertValue(source, sourceType, integer.valueType);
  const result = integer.optional ? `match ${value} {
    Some(value) => ${layout.abiType} { present: 1, value: ${convert("value")} },
    None => ${layout.abiType}::default(),
  }` : convert(value);
  return { ...layout, suffix: ` -> ${layout.abiType}`, result };
}
