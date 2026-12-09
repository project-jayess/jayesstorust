import { classDeclaration } from "./class-declarations.js";

export function superMembers(symbols, receiverName, member) {
  const ownerId = member.superOwnerId;
  const start = ownerId ? classDeclaration(symbols, ownerId)?.factory.baseClass : symbols.get(receiverName);
  const members = new Map();
  for (let ancestor = start; ancestor; ancestor = ancestor.baseClass) {
    const table = ownerId ? classDeclaration(symbols, ancestor.classIdentity.id).public : ancestor.classMembers;
    for (const [name, candidate] of table) {
      if (!members.has(name)) members.set(name, candidate);
    }
  }
  return members;
}
