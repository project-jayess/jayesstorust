import { Buffer } from "node:buffer";
import { isUnionType } from "../semantic/value-types.js";
import { emitAggregate } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { rustType, stringLiteral } from "./value-types.js";
import { hasRuntimeFields, publicFieldSlots } from "../ast/class-field-slots.js";
import { storedFieldKey } from "./emit-class-field-keys.js";

function project(operation, key, value, type, item) {
  if (operation === "object.keys") return key;
  if (operation === "object.values") return convertValue(value, type, item);
  return emitAggregate([key, convertValue(value, type, item.fields[1][1])]);
}

function fixedFields(source, type, item, project) {
  // Match the UTF-8 key order of the BTreeMap used for mutable objects.
  const fields = type.fields.map(([name, field], index) => ({ name, field, index }))
    .sort((left, right) => Buffer.compare(Buffer.from(left.name), Buffer.from(right.name)));
  const reads = fields.map(({ name, field, index }) => {
    const key = stringLiteral(name);
    if (type.sparse) {
      const value = project(key, "value.clone()", field);
      return `if let Some(value) = &slots.${index} { items.push(${value}); }`;
    }
    return `items.push(${project(key, `slots.${index}.clone()`, field)});`;
  });
  return `{ let slots = ${source}.borrow(); let mut items: Vec<${item}> = Vec::new();
    ${reads.join(" ")} items }`;
}

export function emitObjectSnapshot(source, type, item, project, omitted = []) {
  if (hasRuntimeFields(type)) {
    const fields = publicFieldSlots(type).filter(({ name }) => !omitted.includes(name));
    const reads = fields.map((field) => `if let Some(value) = &slots.${field.index} {
      let key = ${storedFieldKey(field, "slots")};
      items.push((key.clone(), ${project("key", "value.clone()", field.type)}));
    }`);
    return `{ let slots = ${source}.borrow(); let mut items: Vec<(std::rc::Rc<str>, ${item})> = Vec::new();
      ${reads.join(" ")} items.sort_by(|left, right| left.0.cmp(&right.0));
      items.into_iter().map(|(_, value)| value).collect::<Vec<_>>() }`;
  }
  if (type.kind === "record") return fixedFields(source, type, item, project);
  const value = project("key.clone()", "value.clone()", type.element);
  return `{ let slots = ${source}.borrow(); slots.iter().map(|(key, value)| ${value}).collect::<Vec<_>>() }`;
}

export function emitObjectEnumeration(operation, source, type, { element }) {
  const projectItem = (key, value, field) => project(operation, key, value, field, element);
  const emit = (code, type) => emitObjectSnapshot(code, type, rustType(element), projectItem);
  const output = isUnionType(type) ? matchUnion("object", type, "fields", emit) : emit("object", type);
  return `{ let object = ${source}; std::rc::Rc::new(${output}) }`;
}
