import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { featureList } from "./cargo-dependencies.js";

export function configMembers() {
  const members = memberList();
  const path = mutable(["string"]);
  for (const suffix of ["", "Json", "Toml", "Ini", "Dotenv"]) {
    const name = join(["load", suffix], "");
    const crates = suffix === "" || suffix === "Toml" ? mutable(["toml"]) : featureList();
    addTypedMember(members, "config", name, "task", path, 1, crates);
    addTypedMember(members, "config", join([name, "Sync"], ""), "json", path, 1, crates);
  }
  const object = "dictionary|json|record";
  addTypedMember(members, "config", "merge", "json", mutable([object, object]));
  addTypedMember(members, "config", "get", "json", mutable([object, "string", ""]));
  addTypedMember(members, "config", "requireKey", "json", mutable([object, "string"]));
  return members;
}

export function tomlMembers() {
  const members = memberList();
  const crates = mutable(["toml"]);
  addTypedMember(members, "toml", "parse", "json", mutable(["string"]), 1, crates);
  addTypedMember(members, "toml", "stringify", "string", mutable(["dictionary|json|record"]), 1, crates);
  return members;
}
