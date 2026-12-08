import { streamPipePair } from "../semantic/stream-pipe-pair.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitAsyncTask } from "./emit-async-task.js";
import { readField } from "./emit-object.js";
import { emitStreamPipe } from "./emit-stream-pipe.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { matchUnion } from "./emit-union.js";

export function emitStreamPipeBatch(operation, [pairs, size], type) {
  const transfer = (pair, shape) => {
    const { read, write, source } = streamPipePair(shape);
    return `{
      let handle = ${pair};
      let fields = handle.borrow();
      let reader = fields.${read}.clone();
      let writer = fields.${write}.clone();
      Box::new(move || ${emitStreamPipe(operation, ["reader", "writer", "chunk_size"], source)}) as Box<dyn FnOnce()>
    }`;
  };
  const capture = (value, pairType) => isUnionType(pairType)
    ? matchUnion(value, pairType, "pair", transfer) : transfer(value, pairType);
  const transfers = type.kind === "array"
    ? `vec![${type.fields.map(([index, field]) => capture(readField("pairs", { index, type: field }), field)).join(", ")}]`
    : `pairs.iter().cloned().map(|pair| ${capture("pair", type.element)}).collect()`;
  const run = `{
    ${emitReadChunkSize("chunk_size", operation)}
    for transfer in transfers { transfer(); }
  }`;
  return `{
    let pairs = ${pairs};
    let chunk_size = ${size};
    let transfers: Vec<Box<dyn FnOnce()>> = ${transfers};
    ${operation === "stream.pipeAll" ? emitAsyncTask(run) : run}
  }`;
}
