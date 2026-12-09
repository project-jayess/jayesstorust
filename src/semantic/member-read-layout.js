import { checkMember } from "./check-member.js";
import { isRecordType, isUnionType, joinTypes } from "./value-types.js";
import { hasRuntimeFields } from "../ast/class-field-slots.js";

export function checkMemberRead(expression, receiver, check, fail, optional = false) {
  if (!isUnionType(receiver)) return readMember(receiver, expression.member, check, fail, optional);

  let indexType;
  const readIndex = (node) => indexType ??= check(node);
  expression.memberAlternatives = receiver.members.map((type) => {
    const member = { ...expression.member };
    return { member, type: readMember(type, member, readIndex, fail, optional) };
  });
  return joinTypes(expression.memberAlternatives.map(({ type }) => type));
}

function readMember(receiver, member, check, fail, optional) {
  if (optional && member.kind !== "privateName" && !member.subscript && isRecordType(receiver) &&
      !hasRuntimeFields(receiver) && !receiver.fields.some(([name]) => name === member.name)) {
    member.index = -1;
    member.type = "null";
    return "null";
  }
  return checkMember(receiver, member, fail, check);
}
