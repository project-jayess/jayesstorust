import { emitReadSubprocessStream } from "./emit-subprocess-stream.js";
import { emitFileStream } from "./emit-file-stream.js";
import { emitStreamPipe } from "./emit-stream-pipe.js";
import { emitStreamPipeBatch } from "./emit-stream-pipe-batch.js";
import { emitStreamCollection } from "./emit-stream-collection.js";
import { emitStreamChunks } from "./emit-stream-chunks.js";
import { emitStreamCopy } from "./emit-stream-copy.js";
import { streamCollectionOperations } from "../stdlib/stream-collection-operations.js";

export function emitStream(operation, args, inputType) {
  const collection = streamCollectionOperations.get(operation);
  if (collection) return emitStreamCollection(operation, args, inputType, collection);
  if (operation === "stream.copySync") return emitStreamCopy(args);
  if (operation === "stream.chunks" || operation === "stream.chunksSync") {
    return emitStreamChunks(operation, args, inputType);
  }
  if (operation === "stream.readChunkSync" && inputType === "subprocessStream") return emitReadSubprocessStream(...args);
  if (operation === "stream.pipeAllSync" || operation === "stream.pipeAll") {
    return emitStreamPipeBatch(operation, args, inputType);
  }
  if (["stream.pipeSync", "stream.pipeTextSync", "stream.teeSync", "stream.pipeWithCancellationSync"].includes(operation)) {
    return emitStreamPipe(operation, args, inputType);
  }
  return emitFileStream(operation, args);
}
