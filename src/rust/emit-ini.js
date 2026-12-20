import { isUnionType, nullable } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitIniParse } from "./emit-ini-parse.js";
import { readStoredField } from "./emit-object.js";
import { matchUnion, tryConvertValue } from "./emit-union.js";
import { stringLiteral } from "./value-types.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";
import { configPairsRuntime } from "./config-pairs-runtime.js";
import { iniRuntime } from "./ini-runtime.js";

function visitObject(source, type, visit) {
  if (type.kind === "dictionary") {
    return `for (key, value) in ${source}.borrow().iter() { ${visit("key.clone()", "value.clone()", type.element)} }`;
  }
  return publicFieldSlots(type).map(({ name, keyIndex, index, type: fieldType }) => {
    const value = readStoredField(source, { index, type: fieldType });
    const key = keyIndex === undefined ? stringLiteral(name) : `${readStoredField(source, { index: keyIndex, type: "string" })}.unwrap()`;
    const write = visit(key, "value", fieldType);
    return type.sparse ? `if let Some(value) = ${value} { ${write} }`
      : `{ let value = ${value}; ${write} }`;
  }).join(" ");
}

function collect(key, value, type) {
  if (isUnionType(type)) return matchUnion(value, type, "item", (item, member) => `{ ${collect(key, item, member)} }`) + ";";
  if (type === "string") return `root.insert(${key}, ${value});`;
  return `{
    let section = ${value};
    let pairs = sections.entry(${key}).or_default();
    ${visitObject("section", type, (key, value) => `pairs.insert(${key}, ${value});`)}
  }`;
}

export function emitIni(operation, [input, key], type, result) {
  if (operation === "ini.parse") return emitIniParse(input);
  if (operation !== "ini.stringify") {
    return `{ let input = ${input}; let key = ${key};
      let value = input.borrow().get(&key).cloned();
      ${tryConvertValue("value", nullable(type.element), result.inner)} }`;
  }
  const failed = emitThrow("error");
  return `{
    ${configPairsRuntime}
    ${iniRuntime}
    type Text = std::rc::Rc<str>;
    type Pairs = std::collections::BTreeMap<Text, Text>;
    let input = ${input};
    let mut root = Pairs::new();
    let mut sections = std::collections::BTreeMap::<Text, Pairs>::new();
    ${visitObject("input", type, collect)}
    std::rc::Rc::<str>::from(format_ini(root, sections).unwrap_or_else(|error| { ${failed} }))
  }`;
}
