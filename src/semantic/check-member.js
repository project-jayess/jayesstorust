import { isAggregateType, isRecordType, joinTypes, nullable, typeName } from "./value-types.js";
import { checkPrivateReceiver } from "./private-receiver.js";
import { classPrivateFieldName } from "../ast/class-member-name.js";
import { checkPendingClassField } from "./class-initializer-receiver.js";
import { restIndexChoices } from "./rest-index.js";
import { hasRuntimeFields } from "../ast/class-field-slots.js";
import { runtimeFieldLookup } from "./class-field-lookup.js";

export function checkMember(type, member, fail, checkIndex) {
  if (member.kind === "privateName") {
    if (!checkPrivateReceiver(type, member, fail)) return undefined;
    const key = type.classSlots ? classPrivateFieldName(member.privateDeclaration.ownerId, member.name) : member.name;
    const index = type.privateFields?.findIndex(([name]) => name === key) ?? -1;
    if (index === -1) {
      checkPendingClassField(type, member, key, fail);
      fail(member, `Unknown private field '${member.name}'`);
    }
    return staticField(type, member, type.fields.length + index, type.privateFields[index][1]);
  }
  if (!member.subscript) {
    if (!isRecordType(type)) fail(member, "Property access requires an object binding");
    const index = type.fields.findIndex(([name]) => name === member.name);
    if (index === -1) {
      checkPendingClassField(type, member, member.name, fail);
      if (hasRuntimeFields(type)) return runtimeFieldLookup(type, member, member.name, checkIndex, fail);
      fail(member, `Unknown object field '${member.name}'`);
    }
    return staticField(type, member, index);
  }
  if (type?.restMinimum !== undefined) {
    const key = member.subscript;
    if (key.kind !== "number" && checkIndex(key) !== "number") fail(key, "Array indices require number values");
    const present = restIndexChoices(member)?.every((position) => position < type.restMinimum) ?? false;
    member.restIndex = { element: type.element, present };
    member.type = present ? type.element : nullable(type.element);
    return member.type;
  }
  if (!isAggregateType(type)) fail(member, "Indexed access requires an array or object binding");

  const object = isRecordType(type);
  const { kind, value } = member.subscript;
  if (object && kind === "string") {
    const index = type.fields.findIndex(([name]) => name === value);
    if (index === -1) {
      checkPendingClassField(type, member, value, fail);
      if (hasRuntimeFields(type)) return runtimeFieldLookup(type, member, value, checkIndex, fail);
    }
    return staticField(type, member, index);
  }
  if (!object && kind === "number" && Number.isSafeInteger(value) && value >= 0) {
    return staticField(type, member, value < type.fields.length ? value : -1);
  }
  if (hasRuntimeFields(type)) return runtimeFieldLookup(type, member, undefined, checkIndex, fail);

  const keyType = object ? "string" : "number";
  const actual = checkIndex(member.subscript);
  if (actual !== keyType) fail(member.subscript, `${object ? "Object keys" : "Array indices"} require ${keyType} values, got ${typeName(actual)}`);
  member.dynamicFields = type.fields.map(([key, field], index) => slot(type, key, index, field));
  member.keyType = keyType;
  member.type = joinTypes(["null", ...type.fields.map(([, field]) => field)]);
  return member.type;
}

function staticField(type, member, index, field = type.fields[index]?.[1] ?? "null") {
  member.index = index;
  member.slotType = field;
  member.sparse = type.sparse && index >= 0;
  member.required = type.classSlots && index >= 0 && !type.optionalClassFields?.includes(type.fields[index]?.[0]);
  member.type = member.sparse && !member.required ? nullable(member.slotType) : member.slotType;
  return member.type;
}

export function slot(aggregate, key, index, type) {
  return {
    key, index, slotType: type, sparse: aggregate.sparse,
    type: aggregate.sparse ? nullable(type) : type,
  };
}
