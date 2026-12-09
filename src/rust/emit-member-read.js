import { readDynamicIndex, readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { readRestIndex } from "./emit-rest-array.js";
import { emitMemberKey } from "./emit-member-key.js";

export function emitMemberRead(expression, receiver, valueType, resultType, emit) {
  const read = (name, member, index) => {
    if (member.restIndex) return readRestIndex(name, index ?? emit(member.subscript), member);
    if (member.dynamicFields) return readDynamicIndex(name, index ?? emitMemberKey(member, emit), member);
    return readField(name, member);
  };
  const { member, memberAlternatives } = expression;
  if (!memberAlternatives) return read(receiver, member);

  const object = "_jayess_member_object";
  const index = memberAlternatives.some(({ member }) => member.dynamicFields || member.restIndex)
    ? "_jayess_member_index" : undefined;
  const access = matchUnion(object, valueType, "_jayess_member_arm", (name, alternative) => {
    const { member, type } = memberAlternatives[valueType.members.indexOf(alternative)];
    return convertValue(read(name, member, index), type, resultType);
  });
  const key = index ? `let ${index} = ${emitMemberKey(member, emit)}; ` : "";
  return `{ let ${object} = ${receiver}; ${key}${access} }`;
}
