import { requireType } from "../semantic/check-expression.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { subprocessResultBuiltins } from "./subprocess-result.js";
import { subprocessCommandBuiltins, subprocessCompletion } from "./subprocess-commands.js";
import { subprocessPipelineBuiltins } from "./subprocess-pipeline.js";

function handle(name, result) {
  return [name, typedIntrinsic(`subprocess.${name}`, 1, ([type], [node], fail) => {
    requireType(type, "processHandle", node, "Subprocess operations", fail);
    return result;
  })];
}

export const subprocessBuiltins = new Map([
  ...subprocessCommandBuiltins,
  ...subprocessPipelineBuiltins,
  handle("join", subprocessCompletion),
  handle("kill", "null"),
  handle("stdout", "subprocessStream"),
  handle("stderr", "subprocessStream"),
  ["isProcessHandle", { intrinsic: "subprocess.isProcessHandle", parameterTypes: ["any"], returnType: "boolean" }],
  ...subprocessResultBuiltins,
]);
