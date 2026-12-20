import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { addHttpServerMembers } from "./http-server-members.js";

export function httpMembers() {
  const members = memberList();
  const client = mutable(["ureq"]);
  for (const operation of [
    { name: "request", types: mutable(["record"]), count: 1 },
    { name: "requestWithTimeout", types: mutable(["record", "number"]), count: 2 },
    { name: "requestWithCancellation", types: mutable(["record", "cancellationToken"]), count: 2 },
    { name: "requestWithTimeoutAndCancellation", types: mutable(["record", "number", "cancellationToken"]), count: 3 },
  ]) {
    addTypedMember(members, "http", operation.name, "task", operation.types, operation.count, client);
  }
  const input = mutable(["record"]);
  for (const name of ["text", "method", "path", "url", "pathname"]) { addTypedMember(members, "http", name, "string", input); }
  for (const name of ["bytes", "body"]) { addTypedMember(members, "http", name, "bytes", input); }
  for (const name of ["headers", "params", "query"]) { addTypedMember(members, "http", name, "dictionary", input); }
  for (const name of ["header", "queryParam"]) { addTypedMember(members, "http", name, "string?", mutable(["record", "string"])); }
  for (const name of ["bodyBytes", "collectBody"]) { addTypedMember(members, "http", name, "bytes", mutable(["record", "record"]), 1); }
  addTypedMember(members, "http", "bodyText", "string", mutable(["record", "record"]), 1);
  addTypedMember(members, "http", "json", "json", input);
  addTypedMember(members, "http", "textBody", "string", mutable(["string"]));
  addTypedMember(members, "http", "bytesBody", "bytes", mutable(["bytes"]));
  addTypedMember(members, "http", "jsonBody", "string", mutable([""]));
  const signing = mutable(["ring"]);
  addTypedMember(members, "http", "signSession", "string", mutable(["string", "string"]), 2, signing);
  addTypedMember(members, "http", "verifySession", "string?", mutable(["string?", "string"]), 2, signing);
  addTypedMember(members, "http", "getSignedCookie", "string?", mutable(["record", "string", "string"]), 3, signing);
  addHttpServerMembers(members);
  return members;
}
