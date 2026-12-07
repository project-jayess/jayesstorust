import { isSharedType, sameType } from "../semantic/value-types.js";

export function emitNativeSequenceSnapshot(array, source, element, convertItem) {
  if (source.kind !== "array") {
    const values = source.kind === "vector" ? `${array}.borrow()` : array;
    if (sameType(source.element, element)) return `{ let items = ${values}.clone(); std::rc::Rc::new(items) }`;
    const converted = convertItem("item", source.element);
    return `std::rc::Rc::new(${values}.iter().cloned().map(|item| ${converted}).collect::<Vec<_>>())`;
  }
  const items = source.fields.map(([, type], index) => {
    const item = `fields.${index}${isSharedType(type) ? ".clone()" : ""}`;
    return convertItem(item, type);
  }).join(", ");
  return `{ let source = ${array}; let fields = source.borrow(); std::rc::Rc::new(vec![${items}]) }`;
}
