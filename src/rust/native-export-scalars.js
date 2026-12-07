import { isNullableType } from "../semantic/value-types.js";

const scalar = new Map([["number", "f64"], ["boolean", "u8"], ["null", "u8"]]);
const nullableNames = new Map([
  ["number", "JayessOptionalNumber"], ["boolean", "JayessOptionalBoolean"],
]);

function optionalDeclaration(type, name) {
  return { name, fields: [["present", "u8"], ["value", scalar.get(type)]] };
}

export function nativeScalarParameter(type, arg) {
  if (!isNullableType(type)) {
    return { abiType: scalar.get(type), parameter: `${arg}: ${scalar.get(type)}`, input: fromABI(type, arg) };
  }
  const name = nullableNames.get(type.inner);
  return {
    abiType: name,
    parameter: `${arg}: ${name}`,
    input: `if ${arg}.present != 0 { Some(${fromABI(type.inner, `${arg}.value`)}) } else { None }`,
    declaration: optionalDeclaration(type.inner, name),
  };
}

function fromABI(type, value) {
  if (type === "null") return `{ let _ = ${value}; () }`;
  return type === "boolean" ? `${value} != 0` : value;
}

export function nativeScalarResult(type, call, stored = false) {
  if (type === "null" && stored) return { abiType: "u8", result: `{ let _ = ${call}; 0_u8 }` };
  if (type === "null") return { suffix: "", result: call };
  if (type === "number") return { abiType: "f64", suffix: " -> f64", result: call };
  if (type === "boolean") return { abiType: "u8", suffix: " -> u8", result: `u8::from(${call})` };
  if (!isNullableType(type) || !nullableNames.has(type.inner)) return undefined;
  const name = nullableNames.get(type.inner);
  const value = type.inner === "boolean" ? "u8::from(value)" : "value";
  const zero = type.inner === "boolean" ? "0" : "0.0";
  return {
    abiType: name,
    suffix: ` -> ${name}`,
    declaration: optionalDeclaration(type.inner, name),
    result: `match ${call} {
        Some(value) => ${name} { present: 1, value: ${value} },
        None => ${name} { present: 0, value: ${zero} },
    }`,
  };
}
