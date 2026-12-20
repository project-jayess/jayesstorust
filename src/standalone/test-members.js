import { join, length, mutable, pop, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

function addAssertion(members, name, target, result, parameters) {
  const count = length(parameters);
  push(parameters, "string|null");
  push(members, moduleMember(name, "function", join(["runtime::assert_", target], ""),
    count, count + 1, false, callTypes(parameters, result)));
}

export function testMembers(runner) {
  const members = memberList();
  addAssertion(members, runner ? "assertOk" : "ok", "ok", "null", mutable([""]));
  addAssertion(members, runner ? "assertEqual" : "equal", "equal", "null", mutable(["", ""]));
  addAssertion(members, runner ? "assertNotEqual" : "notEqual", "notEqual", "null", mutable(["", ""]));
  addAssertion(members, runner ? "assertThrows" : "throws", "throws", "string", mutable(["function"]));
  if (runner) {
    addTypedMember(members, "test", "test", "record", mutable(["string", "function"]));
    addTypedMember(members, "test", "run", "task", mutable(["array|sequence"]));
  } else {
    const messageOnly = mutable([""]);
    pop(messageOnly);
    addAssertion(members, "fail", "fail", "null", messageOnly);
  }
  return members;
}
