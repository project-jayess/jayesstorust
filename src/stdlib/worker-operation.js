import { isTransferable } from "../semantic/thread-values.js";
import { functionType } from "../semantic/value-types.js";
import { taskWithStoredValues } from "../semantic/task-storage.js";
import { joinThrows } from "../semantic/local-exceptions.js";

export function workerOperation(intrinsic, handleKind) {
  return {
    parameterTypes: ["any", "any"],
    checkArguments([worker, values], check, fail) {
      if (worker.kind !== "identifier" || worker.member) fail(worker, `${intrinsic} requires a named Jayess function`);
      const input = check(values);
      if (input?.kind !== "array" || !isTransferable(input)) {
        fail(values, `${intrinsic} requires a fixed array of transferable arguments`);
      }
      return [check(worker, functionType(input.fields.map(([, type]) => type), "null")), input];
    },
    resolveIntrinsic(_, args, fail) {
      const worker = args[0].functionValue;
      if (!worker) fail(args[0], `${intrinsic} requires a named Jayess function`);
      const background = handleKind === "asyncTask";
      if (background && worker.returnType?.kind !== "asyncTask") {
        fail(args[0], `${intrinsic} requires a task-returning function`);
      }
      const failure = joinThrows(worker.throws, background ? worker.returnType.rejection : undefined);
      if (failure !== undefined && !isTransferable(failure)) {
        fail(args[0], `${intrinsic} requires a transferable worker ${background ? "rejection" : "exception"}`);
      }
      const result = background ? worker.returnType.result : worker.returnType;
      if (!isTransferable(result)) fail(args[0], `${intrinsic} requires a transferable worker result`);
      return {
        intrinsic, worker, returnType: background ? taskWithStoredValues(result, failure) :
          { kind: handleKind, result, ...(failure === undefined ? {} : { throws: failure }) },
        checkWorker: () => validateWorker(worker, args[0], fail),
      };
    },
  };
}

function validateWorker(worker, node, fail, visited = new Set()) {
  if (visited.has(worker)) return;
  visited.add(worker);
  if (worker.accessesModuleState || worker.dependency || worker.dependencies) {
    fail(node, "Worker functions cannot access module state or call native dependencies");
  }
  for (const callee of worker.calls ?? []) validateWorker(callee, node, fail, visited);
}
