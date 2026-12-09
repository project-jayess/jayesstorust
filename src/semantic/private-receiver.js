export function checkPrivateReceiver(type, member, fail) {
  const { ownerId, classSide } = member.privateDeclaration;
  const identity = type?.classIdentity;
  if (!classSide && (ownerId === identity?.id || identity?.ancestors?.includes(ownerId))) return true;
  return wrongReceiver(member, fail);
}

export function checkPrivateClass(symbol, member, fail) {
  const { ownerId, classSide } = member.privateDeclaration;
  if (classSide && ownerId === symbol?.classIdentity?.id) return true;
  return wrongReceiver(member, fail);
}

function wrongReceiver(member, fail) {
  const message = member.privateDeclaration.classSide
    ? `Private static member '${member.name}' requires its declaring class`
    : `Private member '${member.name}' requires an instance of its declaring class`;
  fail?.(member, message);
  return false;
}
