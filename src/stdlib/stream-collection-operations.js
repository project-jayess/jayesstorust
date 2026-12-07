export const streamCollectionOperations = new Map([
  ["stream.readAllBytesSync", { result: "bytes" }],
  ["stream.readAllTextSync", { result: "string" }],
  ["stream.collectBytesSync", { result: "bytes", bounded: true }],
  ["stream.collectTextSync", { result: "string", bounded: true }],
]);
