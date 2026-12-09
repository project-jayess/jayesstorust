import { isUnionType, nullable } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitIniParse } from "./emit-ini-parse.js";
import { readStoredField } from "./emit-object.js";
import { matchUnion, tryConvertValue } from "./emit-union.js";
import { stringLiteral } from "./value-types.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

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
  const invalid = emitThrow('"ini.stringify: key, value, or section cannot be represented"');
  return `{
    type Text = std::rc::Rc<str>;
    type Pairs = std::collections::BTreeMap<Text, Text>;
    let input = ${input};
    let mut root = Pairs::new();
    let mut sections = std::collections::BTreeMap::<Text, Pairs>::new();
    ${visitObject("input", type, collect)}
    if let Some(pairs) = sections.remove("") { root.extend(pairs); }
    let mut text = String::new();
    if sections.keys().any(|name| root.contains_key(name)) { ${invalid} }
    let write_pairs = |text: &mut String, pairs: Pairs| {
      for (key, value) in pairs {
        if key.is_empty() || key.trim() != key.as_ref() || key.starts_with(['[', '#', ';'])
          || key.contains(['=', '\\r', '\\n']) || value.trim() != value.as_ref() || value.contains(['\\r', '\\n']) {
          ${invalid}
        }
        text.push_str(&key); text.push('='); text.push_str(&value); text.push('\\n');
      }
    };
    write_pairs(&mut text, root);
    for (name, pairs) in sections {
      if name.trim() != name.as_ref() || name.contains(['[', ']', '\\r', '\\n']) { ${invalid} }
      text.push('['); text.push_str(&name); text.push_str("]\\n");
      write_pairs(&mut text, pairs);
    }
    std::rc::Rc::<str>::from(text)
  }`;
}
