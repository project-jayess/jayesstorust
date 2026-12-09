import { storedFields } from "../ast/aggregate-fields.js";
import { closedDataValues } from "./container-data-values.js";
import { isAggregateType, isScalarStorage, recordType, valueAlternatives } from "./value-types.js";
import { classSlotType, declareClassField } from "./class-slot-type.js";

export function initializerReceiverType(expression, check) {
  const prefix = check(expression.prefix);
  const fields = new Map(prefix.fields);
  const privateFields = new Map(prefix.privateFields);
  const optionalFields = [...(prefix.optionalClassFields ?? [])];
  const order = [...(prefix.classFieldOrder ?? fields.keys())];
  const layout = { fields, privateFields, optionalFields, order };
  for (const { key, value } of expression.initialized) {
    declareClassField(layout, key, expression.ownerId, check(value));
  }
  return classSlotType({ ...recordType(fields, true, prefix.classIdentity, privateFields), initializing: prefix.initializing }, optionalFields, order);
}

export function checkPendingClassField(receiver, member, key, fail) {
  const declared = member.kind === "privateName" ? receiver.initializing?.privateNames : receiver.initializing?.publicNames;
  if (declared?.includes(key)) fail(member, `Cannot use instance field '${member.name ?? key}' before its initializer`);
}

function isInitializerData(type, receiverId) {
  return valueAlternatives(type).every((member) => {
    if (isScalarStorage(member) || member === "bytes" || closedDataValues.includes(member)) return true;
    if (isAggregateType(member)) {
      return member.classIdentity?.id !== receiverId &&
        storedFields(member).every(([, field]) => isInitializerData(field, receiverId));
    }
    return ["sequence", "vector", "dictionary"].includes(member?.kind) && isInitializerData(member.element, receiverId);
  });
}

export function checkInitializerMethodResult(expression, fail) {
  const receiverId = expression.callee.binding.type.classIdentity.id;
  if (!isInitializerData(expression.type, receiverId)) {
    fail(expression, "A method used in a field initializer must return data that cannot retain the unfinished instance");
  }
}
