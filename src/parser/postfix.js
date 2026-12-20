import { parseCallArguments } from "./call-arguments.js";
import { readPrivateUse } from "./private-member.js";

export function parsePostfix(cursor, receiver, offset, read, generator) {
  while (true) {
    if (cursor.consume("?.")) {
      if (cursor.consume("[")) receiver = parseIndexedMember(cursor, receiver, offset, read, generator, true);
      else if (cursor.current.text !== "(") receiver = namedMember(cursor, receiver, offset, true);
      if (cursor.consume("(")) receiver = readCall(cursor, receiver, offset, read, generator);
    } else if (cursor.consume(".")) {
      receiver = namedMember(cursor, receiver, offset, false);
      if (cursor.consume("(")) receiver = readMemberCall(cursor, receiver, offset, read, generator);
    } else if (cursor.consume("[")) {
      receiver = parseIndexedMember(cursor, receiver, offset, read, generator);
    } else return receiver;
  }
}

function readMemberCall(cursor, access, offset, read, generator) {
  const call = { kind: "call", receiver: access.object, callee: access.member, offset };
  const readArgs = () => parseCallArguments(cursor, read, generator);
  call.args = generator ? generator.readAfter(readArgs, (save) => { call.receiver = save(call.receiver); }) : readArgs();
  return call;
}

function namedMember(cursor, receiver, offset, optional) {
  const member = cursor.current.kind === "privateName" ? readPrivateUse(cursor, "read") : cursor.propertyName();
  return memberOf(receiver, member, offset, optional);
}

export function parseIndexedMember(cursor, receiver, offset, read, generator, optional = false) {
  const indexOffset = cursor.current.offset;
  const readIndex = () => read(cursor);
  const branch = optional && generator ? generator.readBranch(readIndex) : {
    resumed: generator ? generator.readAfter(readIndex, (save) => { receiver = save(receiver); }) : readIndex(),
  };
  cursor.expect("]");
  const { resumed, stages } = branch;
  if (stages?.length) return generator.choose("?.[]", receiver, [branch], indexOffset);
  return memberOf(receiver, { subscript: resumed, offset: indexOffset }, offset, optional);
}

function memberOf(receiver, member, offset, optional) {
  return optional ? { kind: "optionalMember", receiver, member, offset }
    : { kind: "member", object: receiver, member, offset };
}

function readCall(cursor, receiver, offset, read, generator) {
  const readArgs = () => parseCallArguments(cursor, read, generator);
  const branch = generator ? generator.readBranch(readArgs) : { resumed: readArgs() };
  return branch.stages?.length
    ? generator.choose("?.()", receiver, [branch], branch.stages[0].offset)
    : { kind: "optionalCall", receiver, args: branch.resumed, offset };
}
