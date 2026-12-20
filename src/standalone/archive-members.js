import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function archiveMembers() {
  const members = memberList();
  const tar = mutable(["tar"]);
  const trees = mutable(["tar", "cap-std"]);
  const sequence = "array|sequence";
  addTypedMember(members, "archive", "createTar", "bytes", mutable([sequence]), 1, tar);
  addTypedMember(members, "archive", "extractTar", "sequence", mutable(["bytes"]), 1, tar);
  const operations = [
    { name: "readTar", parameters: mutable(["string"]), minimum: 1, result: "sequence", crates: tar },
    { name: "writeTar", parameters: mutable(["string", sequence]), minimum: 2, result: "null", crates: tar },
    { name: "createTarFromDirectory", parameters: mutable(["string", "null"]), minimum: 1, result: "bytes", crates: trees },
    { name: "extractTarToDirectory", parameters: mutable(["bytes", "string", "null"]), minimum: 2, result: "number", crates: trees },
  ];
  for (const entry of operations) {
    addTypedMember(members, "archive", entry.name, "task", entry.parameters, entry.minimum, entry.crates);
    addTypedMember(members, "archive", join([entry.name, "Sync"], ""), entry.result, entry.parameters, entry.minimum, entry.crates);
  }
  return members;
}
