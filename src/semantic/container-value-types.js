import { isAggregateType, isScalarStorage, valueAlternatives } from "./value-types.js";
import { closedDataValues } from "./container-data-values.js";

export function isAcyclicCapture(type) {
  return valueAlternatives(type).every((member) => {
    if (member?.storageSafe === true) return true;
    if (member?.kind === "sequence") return isAcyclicCapture(member.element);
    // Fixed slots whose types contain callables cannot be reassigned.
    if (isAggregateType(member)) return member.fields.every(([, field]) => isAcyclicCapture(field));
    return isCallbackFree(member);
  });
}

// A captured container whose slot types exclude callbacks cannot later acquire
// an edge to the closure, even through an alias or a nested container.
function isCallbackFree(type) {
  return valueAlternatives(type).every((member) => {
    if (isStorageLeaf(member)) return true;
    if (member?.kind === "vector" || member?.kind === "dictionary") return isCallbackFree(member.element);
    return isAggregateType(member) && member.fields.every(([, field]) => isCallbackFree(field));
  });
}

// Typed storage edges descend through the type tree. Callable captures and
// native handles can retain values that are invisible in their public type.
export function isAcyclicContainerValue(type) {
  return valueAlternatives(type).every((member) => {
    if (isStorageLeaf(member)) return true;
    if (member?.kind === "function") return member.storageSafe === true;
    if (member?.kind === "vector" || member?.kind === "dictionary") {
      return isAcyclicContainerValue(member.element);
    }
    return isAggregateType(member) && member.fields.every(([, field]) => isAcyclicContainerValue(field));
  });
}

function isStorageLeaf(type) {
  return type === "bytes" || closedDataValues.includes(type) || isScalarStorage(type);
}
