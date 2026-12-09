import { emitThrow } from "./exception-payload.js";
import { emitMemberKey } from "./emit-member-key.js";
import { readStatic } from "./emit-module-state.js";
import { quotedString } from "./value-types.js";

export const classReceiver = "_jayess_class_receiver";
export const classKey = "_jayess_class_key";

export function classLookupInputs(receiver, member, emit) {
  const object = receiver ? `let ${classReceiver} = ${receiver};` : "";
  return `${object} let ${classKey} = ${emitMemberKey(member, emit)};`;
}

export function classLookupMatch(matches, selected, missing) {
  const arms = matches.map((match) => {
    const { key: { name, binding, keyIndex }, slot } = match;
    const pattern = name === undefined ? "_" : quotedString(name);
    const conditions = [];
    if (binding) conditions.push(`(${readStatic(binding)}).as_ref() == ${classKey}.as_ref()`);
    if (keyIndex !== undefined) conditions.push(`${classReceiver}.borrow().${keyIndex}.as_deref() == Some(${classKey}.as_ref())`);
    if (slot?.sparse) conditions.push(`${classReceiver}.borrow().${slot.index}.is_some()`);
    const guard = conditions.length ? ` if ${conditions.join(" && ")}` : "";
    return `${pattern}${guard} => ${selected(match)},`;
  });
  return `match ${classKey}.as_ref() { ${arms.join(" ")} _ => { ${missing} } }`;
}

export const missingClassMember = () => emitThrow(`format!("Class member '{}' is absent or incompatible", ${classKey})`);
