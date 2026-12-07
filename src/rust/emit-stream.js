import { emitReadSubprocessStream } from "./emit-subprocess-stream.js";
import { emitFileStream } from "./emit-file-stream.js";
import { emitStreamPipe } from "./emit-stream-pipe.js";
import { emitStreamCollection } from "./emit-stream-collection.js";
import { streamCollectionOperations } from "../stdlib/stream-collection-operations.js";

export function emitStream(operation, args, sourceType) {
  const collection = streamCollectionOperations.get(operation);
  if (collection) return emitStreamCollection(operation, args, sourceType, collection);
  if (operation === "stream.readChunkSync" && sourceType === "subprocessStream") return emitReadSubprocessStream(...args);
  if (operation === "stream.pipeSync") return emitStreamPipe(args, sourceType);
  return emitFileStream(operation, args);
}
