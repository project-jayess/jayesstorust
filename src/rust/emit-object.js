import { canAssign, containsFunction, isNullableType, isSharedType, valueAlternatives } from "../semantic/value-types.js";
import { quotedString } from "./value-types.js";
import { convertValue, tryConvertValue } from "./emit-union.js";

export function emitAggregate(fields) {
  const tuple = fields.map((value) => `${value},`).join(" ");
  return `std::rc::Rc::new(std::cell::RefCell::new((${tuple})))`;
}

export function readField(object, member) {
  if (member.index < 0) return `{ let _ = ${object}; () }`;
  const stored = readStoredField(object, member);
  if (!member.sparse) return stored;
  if (member.slotType === "null") return `{ let _ = ${stored}; () }`;
  return isNullableType(member.slotType) ? `(${stored}).flatten()` : stored;
}

export function readStoredField(object, member) {
  const field = `(${object}).borrow().${member.index}`;
  const read = isSharedType(member.slotType ?? member.type) ? `${field}.clone()` : field;
  return `{ let value = ${read}; value }`;
}

export function writeField(object, member, value) {
  return `{ let object = ${object}; let value = ${value}; ${store(member, "value")} }`;
}

export function readDynamicIndex(object, index, member) {
  if (member.type === "null") return `{ let _ = ${object}; let _ = ${index}; () }`;
  const dispatch = dispatchIndex(member, (field) => {
    const read = readField("object", field);
    return convertValue(read, field.type, member.type);
  }, "None");
  return `{ let object = ${object}; let index = ${index}; ${dispatch} }`;
}

export function writeDynamicIndex(object, index, member, value, actual) {
  const wrongType = 'panic!("Jayess assignment value does not match the selected slot type")';
  const dispatch = dispatchIndex(member, (field) => {
    const expected = field.slotType;
    if (containsFunction(expected) || !valueAlternatives(actual).some((type) => canAssign(type, expected))) {
      return wrongType;
    }
    if (canAssign(actual, expected)) return `{ ${store(field, convertValue("value", actual, expected))} }`;
    const convert = tryConvertValue("value", actual, expected);
    return `{ let matched = ${convert}.expect("Jayess assignment value does not match the selected slot type"); ${store(field, "matched")} }`;
  },
    'panic!("Jayess assignment requires an existing array index or object field")');
  return `{ let object = ${object}; let index = ${index}; let value = ${value}; ${dispatch} }`;
}

function store(member, value) {
  const field = `object.borrow_mut().${member.index}`;
  const target = member.sparse ? `*${field}.as_mut().expect("Jayess assignment requires a present object field")` : field;
  return `${target} = ${value};`;
}

function dispatchIndex(member, action, fallback) {
  const string = member.keyType === "string";
  const arms = member.dynamicFields.map((field) => {
    const key = string ? quotedString(field.key) : field.index;
    return `${key} => ${action(field)},`;
  });
  arms.push(`_ => ${fallback}`);
  if (string) return `match index.as_ref() { ${arms.join(" ")} }`;
  return `if index >= 0.0 && index.fract() == 0.0 {
        match index as usize { ${arms.join(" ")} }
    } else { ${fallback} }`;
}
