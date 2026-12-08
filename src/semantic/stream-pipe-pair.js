import { isRecordType } from "./value-types.js";

export function isReadableStream(type) {
  return type === "fileReadStream" || type === "subprocessStream";
}

export function streamPipePair(type) {
  if (!isRecordType(type) || type.sparse) return undefined;
  const read = type.fields.findIndex(([name]) => name === "read");
  const write = type.fields.findIndex(([name]) => name === "write");
  const source = type.fields[read]?.[1];
  if (!isReadableStream(source) || type.fields[write]?.[1] !== "fileWriteStream") return undefined;
  return { read, write, source };
}
