import { requireType } from "../semantic/check-expression.js";
import { nullable } from "../semantic/value-types.js";
import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const expressContextMethods = new Map([
  ["get", { intrinsic: "express.context.get", parameterTypes: ["string"], returnType: nullable("jsonValue") }],
  ["has", { intrinsic: "express.context.has", parameterTypes: ["string"], returnType: "boolean" }],
  ["delete", { intrinsic: "express.context.delete", parameterTypes: ["string"], returnType: "boolean" }],
  ["set", typedIntrinsic("express.context.set", 2, ([key, value], args, fail) => {
    requireType(key, "string", args[0], "Express context keys", fail);
    if (!isJsonValue(value)) fail(args[1], "Express context requires a JSON-compatible value");
    return "null";
  })],
]);
