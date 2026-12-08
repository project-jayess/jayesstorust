import { typedIntrinsic } from "./typed-intrinsic.js";
import { nullable, recordType } from "../semantic/value-types.js";
import { rejectionReason } from "../semantic/task-rejections.js";
import { workerOperation } from "./worker-operation.js";

const native = (name, parameterTypes, returnType) => ({ intrinsic: `thread.${name}`, parameterTypes, returnType });

function workerResult([type], [arg], fail) {
  if (type?.kind !== "threadHandle") fail(arg, "Expected a thread handle");
  return type.result;
}

export const threadBuiltins = new Map([
  ["spawn", workerOperation("thread.spawn", "threadHandle")],
  ["join", typedIntrinsic("thread.join", 1, workerResult, ([type]) => type.throws)],
  ["joinResult", typedIntrinsic("thread.joinResult", 1, (types, args, fail) => recordType([
    ["ok", "boolean"], ["value", nullable(workerResult(types, args, fail))],
    ["error", nullable(rejectionReason(types[0].throws))],
  ]))],
  ["sleep", native("sleep", ["number"], "null")],
  ["hardwareConcurrency", native("hardwareConcurrency", [], "number")],
  ["currentId", native("currentId", [], "string")],
]);
