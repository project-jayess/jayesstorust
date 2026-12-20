import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { featureList } from "./cargo-dependencies.js";

export function uuidMembers() {
  const members = memberList();
  addTypedMember(members, "uuid", "v4", "string", featureList(), 0, mutable(["uuid"]));
  addTypedMember(members, "uuid", "isUuid", "boolean", mutable(["string"]));
  return members;
}

