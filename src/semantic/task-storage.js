import { isCompletionExample } from "./completion-values.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { isAggregateType, taskType, valueAlternatives } from "./value-types.js";

// Only use for task bodies that retain the listed values and have no hidden captures.
export function taskWithStoredValues(result, rejection, values = []) {
  return taskType(result, rejection, values.every((type) => safeTaskCapture(type)));
}

function safeTaskCapture(type, writable = false) {
  return valueAlternatives(type).every((member) => {
    // A later write could put a derived task back into a captured slot.
    if (member?.kind === "asyncTask") return !writable && member.storageSafe === true;
    if (isAggregateType(member)) return storedFields(member).every(([, field]) => safeTaskCapture(field, true));
    if (["sequence", "vector", "dictionary"].includes(member?.kind)) {
      return safeTaskCapture(member.element, writable || member.kind !== "sequence");
    }
    return isCompletionExample(member);
  });
}
