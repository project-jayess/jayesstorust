import { isAggregateType, isScalarStorage, storageDepth, valueAlternatives } from "./value-types.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { closedDataValues } from "./container-data-values.js";

// Task slots have no rank. A new task could otherwise be written back into a
// captured record and retain that record through its own body.
export function captureStorageDepth(types) {
  const rank = maximumRank(types);
  return rank === undefined ? undefined : Math.max(0, rank - 1);
}

function maximumRank(types) {
  let maximum = 0;
  for (const type of types) {
    for (const member of valueAlternatives(type)) {
      const rank = captureRank(member);
      if (rank === undefined) return undefined;
      maximum = Math.max(maximum, rank);
    }
  }
  return maximum;
}

function captureRank(type) {
  if (isStorageLeaf(type)) return 0;
  if (type?.kind === "function") {
    const depth = storageDepth(type);
    return depth === undefined ? undefined : depth + 1;
  }
  if (type?.kind === "iterator" && type.storageSafe) return 0;
  if (isAggregateType(type)) return maximumRank(storedFields(type).map(([, field]) => field));
  if (type?.kind === "sequence") return maximumRank([type.element]);
  if (type?.kind === "vector" || type?.kind === "dictionary") {
    const rank = maximumRank([type.element]);
    // A mutable callback slot accepts values below the rank of the container itself.
    return rank ? rank + 1 : rank;
  }
}

// Typed storage edges descend through the type tree. Callable captures and
// native handles can retain values that are invisible in their public type.
export function isAcyclicContainerValue(type) {
  return valueAlternatives(type).every((member) => {
    if (isStorageLeaf(member)) return true;
    if (member?.kind === "function") return storageDepth(member) !== undefined;
    if (member?.kind === "vector" || member?.kind === "dictionary") {
      return isAcyclicContainerValue(member.element);
    }
    return isAggregateType(member) && storedFields(member).every(([, field]) => isAcyclicContainerValue(field));
  });
}

function isStorageLeaf(type) {
  return type === "bytes" || type === "nativeMedia" || type === "webAsset"
    || closedDataValues.includes(type) || isScalarStorage(type);
}
