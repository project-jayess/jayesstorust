import { arrayType, isNullableType, nullable, sequenceType } from "../semantic/value-types.js";
import { emitAggregate } from "./emit-object.js";

export function isNativeExportDictionary(type) {
  return (isNullableType(type) ? type.inner : type)?.kind === "dictionary";
}

export function nativeExportDictionary(type, source, input, sequenceLayout) {
  const optional = isNullableType(type);
  const element = (optional ? type.inner : type).element;
  const entries = sequenceType(arrayType(["string", element]));
  const sequence = optional ? nullable(entries) : entries;
  const map = (value, convert) => optional ? `(${value}).as_ref().map(|value| ${convert("value")})` : convert(value);

  if (input) {
    const abi = sequenceLayout(sequence, source);
    if (!abi) return undefined;
    const decode = (value) => `std::rc::Rc::new(std::cell::RefCell::new(
      (${value}).iter().map(|row| {
        let fields = row.borrow();
        (fields.0.clone(), fields.1.clone())
      }).collect::<std::collections::BTreeMap<_, _>>()))`;
    return { ...abi, input: map(abi.input, decode) };
  }
  const encode = (value) => `std::rc::Rc::new((${value}).borrow().iter()
    .map(|(key, value)| ${emitAggregate(["key.clone()", "value.clone()"])})
    .collect::<Vec<_>>())`;
  return sequenceLayout(sequence, map(source, encode));
}
