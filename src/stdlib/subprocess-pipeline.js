import { requireType } from "../semantic/check-expression.js";
import { subprocessStage } from "../semantic/subprocess-stage.js";
import { valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { checkPipelineControls } from "./subprocess-control-options.js";

export const subprocessPipelineOperations = new Map([
  ["subprocess.runPipelineSync", "bytes"],
  ["subprocess.spawnPipeline", { kind: "asyncTask", result: "bytes" }],
]);

function pipeline(operation, arity, result) {
  return typedIntrinsic(operation, arity, ([list, maximum, options], [stages, limit, settings], fail) => {
    const entries = list?.kind === "array" ? list.fields.map(([, type]) => type)
      : list?.kind === "sequence" ? [list.element] : undefined;
    if (!entries?.length) fail(stages, `${operation} requires a nonempty fixed array or an immutable sequence of stages`);
    if (!entries.every((type) => valueAlternatives(type).every(subprocessStage))) {
      fail(stages, "Pipeline stages require an executable string and an args array of strings");
    }
    requireType(maximum, "number", limit, "Pipeline byte limit", fail);
    if (arity === 3) checkPipelineControls(options, settings, fail);
    return result;
  });
}

export const subprocessPipelineBuiltins = [...subprocessPipelineOperations].map(([operation, result]) => [
  operation.slice("subprocess.".length),
  { ...pipeline(operation, 2, result), overloads: new Map([[3, pipeline(operation, 3, result)]]) },
]);
