import { sequenceType } from "../semantic/value-types.js";

export const streamCollectionOperations = new Map([
  ["stream.readAllBytesSync", { result: "bytes" }],
  ["stream.readAllTextSync", { result: "string" }],
  ["stream.collectBytesSync", { result: "bytes", limit: "complete" }],
  ["stream.collectTextSync", { result: "string", limit: "complete" }],
  ["stream.readTextSync", { result: "string", limit: "prefix" }],
  ["stream.readLinesSync", { result: sequenceType("string"), limit: "complete" }],
]);
