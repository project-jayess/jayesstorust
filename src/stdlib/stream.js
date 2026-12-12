import { requireType } from "../semantic/check-expression.js";
import { isReadableStream } from "../semantic/stream-pipe-pair.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { deferredBuiltins } from "./deferred-builtins.js";
import { streamCollectionOperations } from "./stream-collection-operations.js";
import { streamPipeBatchBuiltins } from "./stream-pipe-batch.js";
import { iteratorType } from "../semantic/value-types.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `stream.${name}`, parameterTypes, returnType }];
const fileHandles = new Set(["fileReadStream", "fileWriteStream"]);
const [, copyFile] = operation("copySync", ["string", "string"], "null");
const [, copyWithPermissions] = operation("copySync", ["string", "string", "boolean"], "null");

function requireReadable(name, stream, arg, fail) {
  if (!isReadableStream(stream)) fail(arg, `${name} requires a readable stream`);
}

const collection = [...streamCollectionOperations].map(([name, { result, limit }]) => [
  name.slice("stream.".length),
  typedIntrinsic(name, limit ? 2 : 1, ([reader, maximum], args, fail) => {
    requireReadable(name, reader, args[0], fail);
    if (limit) requireType(maximum, "number", args[1], "Stream byte limit", fail);
    return result;
  }),
]);

function pipe(name, { destinations = 1, cancellable = false } = {}) {
  const intrinsic = `stream.${name}`;
  const size = destinations + 1;
  return [name, typedIntrinsic(intrinsic, destinations + (cancellable ? 3 : 2), (types, args, fail) => {
    requireReadable(intrinsic, types[0], args[0], fail);
    for (let index = 1; index <= destinations; index++) {
      requireType(types[index], "fileWriteStream", args[index], "Stream pipe destination", fail);
    }
    requireType(types[size], "number", args[size], "Stream chunk size", fail);
    if (cancellable) requireType(types[size + 1], "cancellationToken", args[size + 1], "Stream cancellation token", fail);
    return "null";
  })];
}

function chunks(name, element) {
  const intrinsic = `stream.${name}`;
  return [name, typedIntrinsic(intrinsic, 3, ([reader, size, count], args, fail) => {
    requireReadable(intrinsic, reader, args[0], fail);
    requireType(size, "number", args[1], "Stream chunk size", fail);
    requireType(count, "number", args[2], "Stream chunk count", fail);
    // File and subprocess readers hold native resources without edges to Jayess generators.
    return iteratorType(element, true);
  })];
}

const synchronous = [
  ...collection,
  operation("openReadSync", ["string"], "fileReadStream"),
  operation("openWriteSync", ["string"], "fileWriteStream"),
  ["copySync", { ...copyFile, overloads: new Map([[3, copyWithPermissions]]) }],
  operation("writeChunkSync", ["fileWriteStream", "bytes"], "null"),
  operation("writeTextSync", ["fileWriteStream", "string"], "null"),
  operation("writeLineSync", ["fileWriteStream", "string"], "null"),
  ["readChunkSync", typedIntrinsic("stream.readChunkSync", 2, ([stream, size], args, fail) => {
    requireReadable("stream.readChunkSync", stream, args[0], fail);
    requireType(size, "number", args[1], "Stream chunk size", fail);
    return "bytes";
  })],
  pipe("pipeSync"),
  pipe("pipeTextSync"),
  pipe("teeSync", { destinations: 2 }),
  pipe("pipeWithCancellationSync", { cancellable: true }),
  ["closeSync", typedIntrinsic("stream.closeSync", 1, ([stream], [arg], fail) => {
    if (!fileHandles.has(stream)) fail(arg, "stream.closeSync requires a file stream");
    return "null";
  })],
];

export const streamBuiltins = new Map([
  ...synchronous, ...deferredBuiltins(synchronous),
  ...streamPipeBatchBuiltins,
  chunks("chunksSync", "bytes"),
  chunks("chunks", { kind: "asyncTask", result: "bytes" }),
  operation("isFileReader", ["any"], "boolean"),
  operation("isFileWriter", ["any"], "boolean"),
  operation("isSubprocessReader", ["any"], "boolean"),
]);
