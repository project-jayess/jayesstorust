import { mutable, pop, push } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

function expressCrates(extra = mutable([""])) {
  const crates = mutable(["tiny_http", "rustls-pemfile", "tokio", "hyper", "hyper-util", "http-body-util", "tokio-rustls"]);
  for (const name of extra) { if (name !== "") { push(crates, name); } }
  return crates;
}

export function expressMembers() {
  const members = memberList();
  const noArguments = mutable([""]);
  pop(noArguments);
  for (const name of ["default", "express", "Router", "json", "urlencoded", "requestLog"]) {
    addTypedMember(members, "express", name, "record", noArguments, 0, expressCrates());
  }
  addTypedMember(members, "express", "bodyJson", "json", mutable(["record"]), 1, expressCrates());
  addTypedMember(members, "express", "serveStatic", "function", mutable(["string", "record"]), 1,
    expressCrates(mutable(["cap-std"])));
  for (const name of ["cors", "rateLimit"]) {
    addTypedMember(members, "express", name, "expressMiddleware", mutable(["record"]), 0, expressCrates());
  }
  addTypedMember(members, "express", "session", "expressMiddleware", mutable(["record"]), 0,
    expressCrates(mutable(["uuid"])));
  addTypedMember(members, "express", "multipart", "expressUploads", mutable(["string", "record"]), 1,
    expressCrates(mutable(["uuid", "multer", "futures-core"])));
  return members;
}
