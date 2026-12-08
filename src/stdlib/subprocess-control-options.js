import { isRecordType } from "../semantic/value-types.js";

const controlTypes = new Map([
  ["timeoutMillis", "number"],
  ["cancellationToken", "cancellationToken"],
]);

export function isSubprocessControlOption(name, type) {
  return controlTypes.has(name) && controlTypes.get(name) === type;
}

export function checkPipelineControls(options, node, fail) {
  if (!isRecordType(options) || options.sparse) fail(node, "Pipeline options require a fixed object");
  for (const [name, type] of options.fields) {
    if (!isSubprocessControlOption(name, type)) fail(node, `Invalid pipeline option '${name}'`);
  }
}
