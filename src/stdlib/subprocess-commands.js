import { requireType } from "../semantic/check-expression.js";
import { isRecordType, nullable, recordType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { subprocessCommandOperations } from "./subprocess-command-operations.js";

export const subprocessCompletion = recordType([
  ["stdout", "string"], ["stderr", "string"], ["exitCode", nullable("number")],
  ["killed", "boolean"], ["timedOut", "boolean"],
]);

const stringOptions = new Set(["cwd", "stdin"]);

function checkOptions(options, node, fail) {
  if (!isRecordType(options) || options.sparse) fail(node, "Subprocess options require a fixed object");
  const fields = new Map(options.fields);
  if (fields.has("stdin") && fields.has("stdinBytes")) {
    fail(node, "Subprocess options accept only one of stdin and stdinBytes");
  }
  for (const [key, type] of fields) {
    if (stringOptions.has(key) && type === "string") continue;
    if (key === "timeoutMillis" && type === "number") continue;
    if (key === "cancellationToken" && type === "cancellationToken") continue;
    if (key === "stdinBytes" && type === "bytes") continue;
    if (key === "env" && isRecordType(type) && !type.sparse && type.fields.every(([, value]) => value === "string")) continue;
    fail(node, `Invalid subprocess option '${key}'`);
  }
}

function commandOperation(name, arity, result, requiresJsonRuntime) {
  const command = typedIntrinsic(name, arity, ([executable, args, options], nodes, fail) => {
    requireType(executable, "string", nodes[0], "Subprocess commands", fail);
    const strings = args?.kind === "array" ? args.fields.every(([, type]) => type === "string")
      : ["sequence", "vector"].includes(args?.kind) && args.element === "string";
    if (!strings) fail(nodes[1], "Subprocess arguments require an array of strings");
    if (arity === 3) checkOptions(options, nodes[2], fail);
    return result;
  });
  if (!requiresJsonRuntime) return command;
  return { ...command, resolveIntrinsic(types, args, fail) {
    return { ...command.resolveIntrinsic(types, args, fail), requiresJsonRuntime };
  } };
}

export const subprocessCommandBuiltins = [...subprocessCommandOperations].map(([name, { mode, projection }]) => {
  const output = projection ?? subprocessCompletion;
  const result = mode === "handle" ? "processHandle" : mode === "task" ? { kind: "asyncTask", result: output } : output;
  const operation = (arity) => commandOperation(name, arity, result, projection === "jsonValue");
  return [name.slice("subprocess.".length), { ...operation(2), overloads: new Map([[3, operation(3)]]) }];
});
