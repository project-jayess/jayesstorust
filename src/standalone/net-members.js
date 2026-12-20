import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function netMembers() {
  const members = memberList();
  const listener = "tcpListener|tcpCallbackListener";
  const endpoint = mutable(["tcpSocket|tcpListener|tcpCallbackListener"]);
  const socket = mutable(["tcpSocket"]);
  addTypedMember(members, "net", "bind", "tcpListener", mutable(["string", "number"]));
  addTypedMember(members, "net", "listen", "tcpCallbackListener", mutable(["string", "number", "function", "record"]), 3);
  for (const operation of [
    { name: "connect", result: "tcpSocket", types: mutable(["string", "number", "record"]), min: 2 },
    { name: "connectWithCancellation", result: "tcpSocket", types: mutable(["string", "number", "record", "cancellationToken"]), min: 4 },
    { name: "connectWithTimeout", result: "tcpSocket", types: mutable(["string", "number", "record", "number"]), min: 4 },
    { name: "connectWithTimeoutAndCancellation", result: "tcpSocket", types: mutable(["string", "number", "record", "number", "cancellationToken"]), min: 5 },
    { name: "accept", result: "tcpSocket", types: mutable([listener]), min: 1 },
    { name: "dispatch", result: "null", types: mutable(["tcpCallbackListener"]), min: 1 },
    { name: "read", result: "bytes|null", types: socket, min: 1 },
    { name: "write", result: "null", types: mutable(["tcpSocket", "bytes"]), min: 2 },
    { name: "readWithCancellation", result: "bytes|null", types: mutable(["tcpSocket", "cancellationToken"]), min: 2 },
    { name: "writeWithCancellation", result: "null", types: mutable(["tcpSocket", "bytes", "cancellationToken"]), min: 3 },
  ]) {
    addTypedMember(members, "net", operation.name, "task", operation.types, operation.min);
    addTypedMember(members, "net", join([operation.name, "Sync"], ""), operation.result, operation.types, operation.min);
  }
  addTypedMember(members, "net", "close", "null", endpoint);
  addTypedMember(members, "net", "localAddress", "string", endpoint);
  addTypedMember(members, "net", "localPort", "number", endpoint);
  addTypedMember(members, "net", "remoteAddress", "string", socket);
  addTypedMember(members, "net", "remotePort", "number", socket);
  addTypedMember(members, "net", "isSocket", "boolean", mutable([""]));
  addTypedMember(members, "net", "isPollingListener", "boolean", mutable([""]));
  return members;
}
