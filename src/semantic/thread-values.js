import { isAggregateType, valueAlternatives } from "./value-types.js";

export function isTransferable(type, allowHandles = true) {
  return valueAlternatives(type).every((member) =>
    ["null", "number", "boolean", "string", "bytes"].includes(member) ||
    (member?.kind === "sequence" && isTransferable(member.element, allowHandles)) ||
    (allowHandles && (member?.kind === "channel" || member === "cancellationToken")) ||
    (isAggregateType(member) && !member.sparse && member.fields.every(([, field]) => isTransferable(field, allowHandles))));
}
