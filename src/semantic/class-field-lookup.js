import { publicFieldSlots } from "../ast/class-field-slots.js";
import { joinTypes, nullable, typeName } from "./value-types.js";
import { selectedClassCandidates } from "../ast/runtime-class-key-source.js";

export function runtimeFieldLookup(type, member, name, check, fail) {
  if (name === undefined) {
    const actual = check(member.subscript);
    if (actual !== "string") fail(member.subscript, `Object keys require string values, got ${typeName(actual)}`);
  }
  const candidates = publicFieldSlots(type).filter((field) => name === undefined || field.name === undefined || field.name === name);
  const fields = selectedClassCandidates(candidates, member);
  member.dynamicFields = fields.map(({ name: key, type: slotType, index, keyIndex }) => ({
    key, index, keyIndex, slotType, sparse: type.sparse, type: nullable(slotType),
  }));
  member.keyType = "string";
  member.type = joinTypes(["null", ...fields.map(({ type }) => type)]);
  return member.type;
}
