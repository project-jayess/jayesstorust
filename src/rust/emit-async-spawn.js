import { emitAsyncWait } from "./emit-async-task.js";
import { emitBackgroundTask } from "./emit-background-task.js";
import { readField } from "./emit-object.js";

export function emitAsyncSpawn(worker, input, type, task) {
  const args = type.fields.map(([, type], index) => readField("arguments", { type, index }));
  const invoke = emitAsyncWait(`${worker.rustPath}(${args.join(", ")})`, "async.spawn");
  return emitBackgroundTask([input], [type], worker.returnType.result,
    ([values]) => `{ let arguments = ${values}; ${invoke} }`, task.rejection);
}
