import { join, mutable } from "jayess:array";
import { addTypedMember } from "./typed-member.js";

export function httpServerCrates() { return mutable(["tiny_http", "rustls-pemfile"]); }

export function addHttpServerMembers(members) {
  const crates = httpServerCrates();
  const server = mutable(["httpServer"]);
  const reply = mutable(["httpReply"]);
  addTypedMember(members, "http", "createServer", "httpServer", mutable(["function", "record"]), 1, crates);
  addTypedMember(members, "http", "dispatch", "task", server, 1, crates);
  addTypedMember(members, "http", "state", "string", server, 1, crates);
  addTypedMember(members, "http", "localPort", "number", server, 1, crates);
  addTypedMember(members, "http", "close", "null", server, 1, crates);
  addTypedMember(members, "http", "getStatus", "number", reply, 1, crates);
  addTypedMember(members, "http", "setStatus", "null", mutable(["httpReply", "number"]), 2, crates);
  addTypedMember(members, "http", "setHeader", "null", mutable(["httpReply", "string", "string"]), 3, crates);
  addTypedMember(members, "http", "write", "null", mutable(["httpReply", "string|bytes"]), 2, crates);
  addTypedMember(members, "http", "end", "null", mutable(["httpReply", "string|bytes"]), 1, crates);
  addTypedMember(members, "http", "sendText", "null", mutable(["httpReply", "string", "record"]), 2, crates);
  addTypedMember(members, "http", "sendBytes", "null", mutable(["httpReply", "bytes", "record"]), 2, crates);
  addTypedMember(members, "http", "sendJson", "null", mutable(["httpReply", "", "record"]), 2, crates);
  addTypedMember(members, "http", "sendFile", "null", mutable(["httpReply", "string", "record"]), 2, crates);
  addTypedMember(members, "http", "notFound", "null", mutable(["httpReply", "string"]), 1, crates);
  addTypedMember(members, "http", "redirect", "null", mutable(["httpReply", "string", "number"]), 2, crates);
  addTypedMember(members, "http", "setSignedCookie", "null", mutable(["httpReply", "string", "string", "string", "record"]), 5,
    mutable(["tiny_http", "rustls-pemfile", "ring"]));
  const routes = mutable(["array|sequence"]);
  addTypedMember(members, "http", "route", "record", mutable(["string", "string", "function"]), 3, crates);
  addTypedMember(members, "http", "router", "sequence", routes, 1, crates);
  addTypedMember(members, "http", "match", "record?", mutable(["sequence", "record"]), 2, crates);
  addTypedMember(members, "http", "handle", "null", mutable(["sequence", "record", "httpReply"]), 3, crates);
  addTypedMember(members, "http", "compose", "function", routes, 1, crates);
  for (const name of ["serveStatic", "serveFiles"]) {
    addTypedMember(members, "http", name, "function", mutable(["string", "record"]), 1,
      mutable(["tiny_http", "rustls-pemfile", "cap-std"]));
  }
  for (const name of ["sendTextStream", "sendBytesStream"]) {
    const body = join([name === "sendTextStream" ? "string" : "bytes", "|fileReadStream|subprocessStream|function"], "");
    addTypedMember(members, "http", name, "task", mutable(["httpReply", body, "record", "number"]), 2, crates);
  }
}
