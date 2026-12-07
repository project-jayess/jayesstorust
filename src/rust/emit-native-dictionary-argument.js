import { isSharedType } from "../semantic/value-types.js";
import { stringLiteral } from "./value-types.js";

export function emitNativeDictionarySnapshot(input, source, element, convertItem) {
  if (source.kind === "record") {
    const entries = source.fields.map(([key, type], index) => {
      const item = `fields.${index}${isSharedType(type) ? ".clone()" : ""}`;
      return `(${stringLiteral(key)}, ${convertItem(item, type, element)})`;
    }).join(", ");
    return `{
      let source = ${input}; let fields = source.borrow();
      std::rc::Rc::new(std::cell::RefCell::new(std::collections::BTreeMap::from([${entries}])))
    }`;
  }
  const converted = convertItem("item.clone()", source.element, element);
  return `{
    let source = ${input}; let fields = source.borrow();
    let entries = fields.iter().map(|(key, item)| (key.clone(), ${converted})).collect();
    std::rc::Rc::new(std::cell::RefCell::new(entries))
  }`;
}
