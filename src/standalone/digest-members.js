import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { addPemMembers, addX509Members } from "./certificate-members.js";

export function cryptoMembers() {
  const members = memberList();
  const ring = mutable(["ring"]);
  const handle = "hashHandle";
  for (const name of ["sha1", "sha256", "sha512"]) {
    addTypedMember(members, "crypto", name, "bytes", mutable(["bytes"]), 1, ring);
  }
  for (const name of ["hmacSha1", "hmacSha256", "hmacSha512"]) {
    addTypedMember(members, "crypto", name, "bytes", mutable(["bytes", "bytes"]), 2, ring);
  }
  addTypedMember(members, "crypto", "hkdfSha256", "bytes", mutable(["bytes", "bytes", "bytes", "number"]), 4, ring);
  addTypedMember(members, "crypto", "randomBytes", "bytes", mutable(["number"]), 1, ring);
  addTypedMember(members, "crypto", "createHash", handle, mutable(["string"]), 1, ring);
  addTypedMember(members, "crypto", "updateHash", handle, mutable([handle, "bytes"]), 2, ring);
  addTypedMember(members, "crypto", "digestHash", "bytes", mutable([handle]), 1, ring);
  addTypedMember(members, "crypto", "isHash", "boolean", mutable([""]));
  addPemMembers(members);
  addX509Members(members);
  return members;
}

export function hashMembers() {
  const members = memberList();
  const ring = mutable(["ring"]);
  const path = mutable(["string"]);
  for (const algorithm of ["sha1", "sha256"]) {
    addTypedMember(members, "hash", join([algorithm, "Bytes"], ""), "string", mutable(["bytes"]), 1, ring);
    addTypedMember(members, "hash", join([algorithm, "Text"], ""), "string", mutable(["string"]), 1, ring);
  }
  for (const name of ["sha1File", "sha256File", "sha256TextFile"]) {
    addTypedMember(members, "hash", name, "task", path, 1, ring);
    addTypedMember(members, "hash", join([name, "Sync"], ""), "string", path, 1, ring);
  }
  const stream = mutable(["fileReadStream|subprocessStream", "number"]);
  addTypedMember(members, "hash", "streamSha1", "task", stream, 2, ring);
  addTypedMember(members, "hash", "streamSha256", "task", stream, 2, ring);
  return members;
}
