import { isAggregateType, valueAlternatives } from "./value-types.js";
import { storedFields } from "../ast/aggregate-fields.js";

export function isTransferable(type, allowHandles = true) {
  return valueAlternatives(type).every((member) =>
    ["null", "number", "boolean", "string", "bytes"].includes(member) ||
    (member?.kind === "sequence" && isTransferable(member.element, allowHandles)) ||
    (allowHandles && (member?.kind === "channel" || member === "cancellationToken")) ||
    (isAggregateType(member) && !member.sparse && storedFields(member).every(([, field]) => isTransferable(field, allowHandles))));
}
