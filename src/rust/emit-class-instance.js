import { storedFields } from "../ast/aggregate-fields.js";
import { emitAggregate } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";

export function emitClassInstance(type) {
  const fields = storedFields(type).map(() => "None");
  return `{ let instance: ${rustType(type)} = ${emitAggregate(fields)}; instance }`;
}

export function emitClassFieldInitialization(expression, emit) {
  const { receiver, slots, value, computedKey } = expression;
  const replace = (slot) => `instance.borrow_mut().${slot.index}.replace(value)`;
  const selected = expression.runtimeField ? `{
    let name = ${emit(computedKey, false)};
    instance.borrow_mut().${slots[0].keyIndex} = Some(name);
    ${replace(slots[0])}
  }` : computedKey ? `match (${emit(computedKey, false)}).as_ref() {
    ${slots.map((slot) => `${quotedString(slot.name)} => ${replace(slot)},`).join("\n    ")}
    _ => unreachable!("computed class key outside its inferred names"),
  }` : replace(slots[0]);
  return `{
    let instance = ${emit(receiver, false)};
    let value = ${convertValue(emit(value, false), value.type, slots[0].slotType)};
    let previous = ${selected};
    drop(previous);
  }`;
}
