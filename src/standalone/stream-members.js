import { join, length, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

function streams() {
  const reader = "fileReadStream|subprocessStream";
  const writer = "fileWriteStream";
  const file = "fileReadStream|fileWriteStream";
  const input = mutable([reader]);
  const limit = mutable([reader, "number"]);
  const pipe = mutable([reader, writer, "number"]);
  return [
    { name: "openRead", args: mutable(["string"]), result: "fileReadStream" },
    { name: "openWrite", args: mutable(["string"]), result: writer },
    { name: "close", args: mutable([file]), result: "null" },
    { name: "readChunk", args: limit, result: "bytes" },
    { name: "writeChunk", args: mutable([writer, "bytes"]), result: "null" },
    { name: "writeText", args: mutable([writer, "string"]), result: "null" },
    { name: "writeLine", args: mutable([writer, "string"]), result: "null" },
    { name: "readAllBytes", args: input, result: "bytes" },
    { name: "readAllText", args: input, result: "string" },
    { name: "collectBytes", args: limit, result: "bytes" },
    { name: "collectText", args: limit, result: "string" },
    { name: "readText", args: limit, result: "string" },
    { name: "readLines", args: limit, result: "sequence" },
    { name: "pipe", args: pipe, result: "null" },
    { name: "pipeText", args: pipe, result: "null" },
    { name: "tee", args: mutable([reader, writer, writer, "number"]), result: "null" },
    { name: "pipeAll", args: mutable(["array|sequence", "number"]), result: "null" },
    { name: "pipeWithCancellation", args: mutable([reader, writer, "number", "cancellationToken"]), result: "null" },
  ];
}

export function streamMembers() {
  const members = memberList();
  for (const entry of streams()) {
    const arity = length(entry.args);
    addTypedMember(members, "stream", entry.name, "task", entry.args, arity);
    addTypedMember(members, "stream", join([entry.name, "Sync"], ""), entry.result, entry.args, arity);
  }
  const copy = mutable(["string", "string", "boolean"]);
  addTypedMember(members, "stream", "copySync", "null", copy, 2);
  addTypedMember(members, "stream", "copy", "task", copy, 2);
  const chunks = mutable(["fileReadStream|subprocessStream", "number", "number"]);
  addTypedMember(members, "stream", "chunksSync", "iterator", chunks);
  addTypedMember(members, "stream", "chunks", "iterator", chunks);
  for (const name of ["isFileReader", "isFileWriter", "isSubprocessReader"]) {
    addTypedMember(members, "stream", name, "boolean", mutable([""]));
  }
  return members;
}
