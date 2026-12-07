import { nullable } from "../semantic/value-types.js";

const token = "cancellationToken";
const operation = (name, parameterTypes, returnType) => ({ intrinsic: `cancellation.${name}`, parameterTypes, returnType });

export const cancellationBuiltins = new Map([
  ["createCancellationToken", operation("create", [], token)],
  ["cancel", { ...operation("cancel", [token], "null"),
    overloads: new Map([[2, operation("cancel", [token, "string"], "null")]]) }],
  ["isCancelled", operation("isCancelled", [token], "boolean")],
  ["isCancellationToken", operation("isCancellationToken", ["any"], "boolean")],
  ["cancellationReason", operation("reason", [token], nullable("string"))],
]);
