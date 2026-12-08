export function checkPrivateReceiver(type, member, fail) {
  if (type?.classIdentity && member.ownerId === type.classIdentity.id) return true;
  fail?.(member, `Private member '${member.name}' requires an instance of its declaring class`);
  return false;
}
