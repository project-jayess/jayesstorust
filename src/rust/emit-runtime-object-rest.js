import { emitObjectSnapshot } from "./emit-object-enumeration.js";
import { convertValue } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";

export function emitRuntimeObjectRest(name, member, savedKeys) {
  const { source, omitted } = member.runtimeObjectRest;
  const element = member.type.element;
  const row = `(${rustType("string")}, ${rustType(element)})`;
  const snapshot = emitObjectSnapshot(name, source, row,
    (key, value, type) => `(${key}, ${convertValue(value, type, element)})`, omitted);
  const tests = [...omitted.map((name) => `key.as_ref() != ${quotedString(name)}`), ...savedKeys.map((saved) => `key != &${saved}`)];
  const filter = tests.length ? `.filter(|(key, _)| ${tests.join(" && ")})` : "";
  return `std::rc::Rc::new(std::cell::RefCell::new((${snapshot}).into_iter()${filter}.collect::<std::collections::BTreeMap<_, _>>()))`;
}
