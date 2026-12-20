import { iniDocument } from "../stdlib/ini.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";
import { configPairsRuntime } from "./config-pairs-runtime.js";
import { iniRuntime } from "./ini-runtime.js";

export function emitIniParse(input) {
  const type = iniDocument.element;
  const section = type.members.find(({ kind }) => kind === "dictionary");
  const fieldValue = convertValue("value", "string", type);
  const sectionValue = convertValue("std::rc::Rc::new(std::cell::RefCell::new(values))", section, type);
  const failed = emitThrow("error");
  return `{
    ${configPairsRuntime}
    ${iniRuntime}
    type Text = std::rc::Rc<str>;
    let input = ${input};
    let (fields, sections) = parse_ini(&input).unwrap_or_else(|error| { ${failed} });
    let mut root = std::collections::BTreeMap::<Text, ${rustType(type)}>::new();
    for (key, value) in fields {
      let value = Text::from(value);
      root.insert(Text::from(key), ${fieldValue});
    }
    for (name, values) in sections {
      let values = values.into_iter().map(|(key, value)| (Text::from(key), Text::from(value))).collect();
      root.insert(Text::from(name), ${sectionValue});
    }
    std::rc::Rc::new(std::cell::RefCell::new(root))
  }`;
}
