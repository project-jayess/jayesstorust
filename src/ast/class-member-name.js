export function knownMemberName(member) {
  if (member.subscript) return member.subscript.kind === "string" ? member.subscript.value : undefined;
  return member.name;
}

export const classPrivateFieldName = (ownerId, name) => `${ownerId}${name}`;

export const classMemberNames = (member) => member.runtimeName ? [] : member.computedNames ?? [member.name];
