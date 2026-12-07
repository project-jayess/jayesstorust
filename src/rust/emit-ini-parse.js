import { iniDocument } from "../stdlib/ini.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitIniParse(input) {
  const type = iniDocument.element;
  const section = type.members.find(({ kind }) => kind === "dictionary");
  const fieldValue = convertValue("value", "string", type);
  const sectionValue = convertValue("std::rc::Rc::new(std::cell::RefCell::new(values))", section, type);
  const malformed = emitThrow('format!("ini.parse: invalid line {}", index + 1)');
  return `{
    let input = ${input};
    let mut root = std::collections::BTreeMap::<std::rc::Rc<str>, ${rustType(type)}>::new();
    let mut sections = std::collections::BTreeMap::new();
    let mut current = None;
    for (index, line) in input.lines().enumerate() {
      let line = line.trim();
      if line.is_empty() || line.starts_with(['#', ';']) { continue; }
      if let Some(header) = line.strip_prefix('[') {
        let Some(name) = header.strip_suffix(']').map(str::trim) else { ${malformed} };
        if name.is_empty() || name.contains(['[', ']']) { ${malformed} }
        sections.entry(name).or_insert_with(std::collections::BTreeMap::new);
        current = Some(name);
      } else {
        let Some((key, value)) = line.split_once('=') else { ${malformed} };
        let key = key.trim();
        if key.is_empty() { ${malformed} }
        let key = std::rc::Rc::<str>::from(key);
        let value = std::rc::Rc::<str>::from(value.trim());
        if let Some(name) = current {
          sections.get_mut(name).unwrap().insert(key, value);
        } else {
          root.insert(key, ${fieldValue});
        }
      }
    }
    for (name, values) in sections {
      if root.insert(std::rc::Rc::<str>::from(name), ${sectionValue}).is_some() {
        ${emitThrow('format!("ini.parse: section conflicts with root key {}", name)')}
      }
    }
    std::rc::Rc::new(std::cell::RefCell::new(root))
  }`;
}
