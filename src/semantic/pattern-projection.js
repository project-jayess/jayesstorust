import { coalesceType } from "./check-expression.js";
import { checkMember, slot } from "./check-member.js";
import { arrayType, isNullableType, recordType } from "./value-types.js";

export function projectPatternEntry(member, fallback, layout, check, fail) {
  const { type, array, excluded, computedObjectKey } = layout;
  if (member.restFrom !== undefined) {
    const fields = type.fields.map(([name, field], index) => slot(type, name, index, field))
      .filter(({ key, index }) => array ? index >= member.restFrom : !excluded.has(key));
    member.restFields = fields;
    member.restSparse = !array && (computedObjectKey || type.sparse);
    member.type = array ? arrayType(fields.map((field) => field.slotType))
      : recordType(fields.map(({ key, slotType }) => [key, slotType]), member.restSparse);
  } else if (!array && !member.subscript && !type.fields.some(([name]) => name === member.name)) {
    member.index = -1;
    member.type = "null";
  } else {
    checkMember(type, member, fail, check);
  }
  const useFallback = fallback !== null && (member.type === "null" || isNullableType(member.type));
  return { useFallback, resultType: useFallback ? coalesceType(member.type, check(fallback)) : member.type };
}
