import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";

function insertPairs(source, type, expected) {
  const { iteration, element } = iterationPlan("of", type);
  if (iteration.types?.length === 0) return "";
  const pair = (code, type) => {
    const key = readField(code, { index: 0, type: "string" });
    const actual = type.fields[1][1];
    const value = convertValue(readField(code, { index: 1, type: actual }), actual, expected);
    return `(${key}, ${value})`;
  };
  const entry = isUnionType(element) ? matchUnion("entry", element, "pair", pair) : pair("entry", element);
  return `for entry in ${emitValueIterator(source, iteration, element)} {
    let (key, value) = ${entry};
    object.insert(key, value);
  }`;
}

export function emitObjectFromEntries(source, type, { element }) {
  const insert = (value, member) => `{ ${insertPairs(value, member, element)} }`;
  const body = isUnionType(type) ? matchUnion("source", type, "entries", insert) : insert("source", type);
  return `{
    let source = ${source};
    let mut object = std::collections::BTreeMap::<${rustType("string")}, ${rustType(element)}>::new();
    ${body};
    std::rc::Rc::new(std::cell::RefCell::new(object))
  }`;
}
