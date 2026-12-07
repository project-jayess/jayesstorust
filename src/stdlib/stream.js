import { requireType } from "../semantic/check-expression.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { streamCollectionOperations } from "./stream-collection-operations.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `stream.${name}`, parameterTypes, returnType }];
const readableStreams = new Set(["fileReadStream", "subprocessStream"]);
const fileHandles = new Set(["fileReadStream", "fileWriteStream"]);

function requireReadable(name, stream, arg, fail) {
  if (!readableStreams.has(stream)) fail(arg, `${name} requires a readable stream`);
}

const collection = [...streamCollectionOperations].map(([name, { result, bounded }]) => [
  name.slice("stream.".length),
  typedIntrinsic(name, bounded ? 2 : 1, ([reader, limit], args, fail) => {
    requireReadable(name, reader, args[0], fail);
    if (bounded) requireType(limit, "number", args[1], "Stream byte limit", fail);
    return result;
  }),
]);

const synchronous = [
  ...collection,
  operation("openReadSync", ["string"], "fileReadStream"),
  operation("openWriteSync", ["string"], "fileWriteStream"),
  operation("writeChunkSync", ["fileWriteStream", "bytes"], "null"),
  ["readChunkSync", typedIntrinsic("stream.readChunkSync", 2, ([stream, size], args, fail) => {
    requireReadable("stream.readChunkSync", stream, args[0], fail);
    requireType(size, "number", args[1], "Stream chunk size", fail);
    return "bytes";
  })],
  ["pipeSync", typedIntrinsic("stream.pipeSync", 3, ([reader, writer, size], args, fail) => {
    requireReadable("stream.pipeSync", reader, args[0], fail);
    requireType(writer, "fileWriteStream", args[1], "Stream pipe destination", fail);
    requireType(size, "number", args[2], "Stream chunk size", fail);
    return "null";
  })],
  ["closeSync", typedIntrinsic("stream.closeSync", 1, ([stream], [arg], fail) => {
    if (!fileHandles.has(stream)) fail(arg, "stream.closeSync requires a file stream");
    return "null";
  })],
];

export const streamBuiltins = new Map([
  ...synchronous, ...deferredBuiltins(synchronous),
  operation("isFileReader", ["any"], "boolean"),
  operation("isFileWriter", ["any"], "boolean"),
  operation("isSubprocessReader", ["any"], "boolean"),
]);
