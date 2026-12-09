import { coalesceType } from "./check-expression.js";
import { checkMember, slot } from "./check-member.js";
import { arrayType, isNullableType, joinTypes, recordType } from "./value-types.js";
import { hasRuntimeFields, publicFieldSlots } from "../ast/class-field-slots.js";
import { isAcyclicContainerValue } from "./container-value-types.js";

export function projectPatternEntry(member, fallback, layout, check, fail) {
  const { type, array, excluded, computedObjectKey } = layout;
  if (member.restFrom !== undefined && type.restMinimum !== undefined) {
    member.restTail = true;
    member.type = { ...type, restMinimum: Math.max(0, type.restMinimum - member.restFrom) };
    return { useFallback: false, resultType: member.type };
  }
  if (member.restFrom !== undefined && hasRuntimeFields(type)) {
    const omitted = member.restExcludedNames ?? [...excluded];
    const fields = publicFieldSlots(type).filter(({ name }) => name === undefined || !omitted.includes(name));
    const types = fields.map(({ type }) => type);
    if (!types.every(isAcyclicContainerValue)) fail(member, "Runtime object rest requires values safe for acyclic storage");
    for (const key of member.restExcludedKeys ?? []) check(key);
    member.runtimeObjectRest = { source: type, omitted };
    member.type = { kind: "dictionary", element: joinTypes(types) };
    return { useFallback: false, resultType: member.type };
  }
  if (member.restFrom !== undefined) {
    const savedKeys = member.restExcludedKeys ?? [];
    for (const key of savedKeys) check(key);
    const fields = type.fields.map(([name, field], index) => slot(type, name, index, field))
      .filter(({ key, index }) => array ? index >= member.restFrom
        : !(member.restExcludedNames?.includes(key) ?? excluded.has(key)));
    member.restFields = fields;
    member.restSparse = !array && (computedObjectKey || type.sparse || savedKeys.length > 0);
    member.type = array ? arrayType(fields.map((field) => field.slotType))
      : recordType(fields.map(({ key, slotType }) => [key, slotType]), member.restSparse);
  } else if (!array && !member.subscript && !hasRuntimeFields(type) && !type.fields.some(([name]) => name === member.name)) {
    member.index = -1;
    member.type = "null";
  } else {
    checkMember(type, member, fail, check);
  }
  const useFallback = fallback !== null && (member.type === "null" || isNullableType(member.type));
  return { useFallback, resultType: useFallback ? coalesceType(member.type, check(fallback)) : member.type };
}
