import { join, mutable } from "jayess:array";
import { encodingFormats } from "../rust/encoding-formats.js";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function encodingMembers() {
  const members = memberList();
  for (const codec of encodingFormats()) {
    addTypedMember(members, "encoding", join([codec.name, "Encode"], ""), codec.output, mutable([codec.input]));
    addTypedMember(members, "encoding", join([codec.name, "Decode"], ""), codec.input, mutable([codec.output]));
  }
  return members;
}
