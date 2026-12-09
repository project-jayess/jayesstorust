import { stringLiteral } from "./value-types.js";

export function emitMemberKey(member, emit) {
  return member.subscript ? emit(member.subscript, false) : stringLiteral(member.name);
}
