import { iterationPlan } from "../semantic/check-iteration.js";
import { arrayType, valueAlternatives } from "../semantic/value-types.js";
import { httpHandlerContext, isHttpHandler, storedHttpHandler } from "./http-handler.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";

const base = typedIntrinsic("http.compose", 1, ([handlers], [arg], fail) => {
  const plan = ["array", "sequence", "vector"].includes(handlers?.kind) && iterationPlan("of", handlers);
  if (!plan) fail(arg, "http.compose requires an array of HTTP handlers");
  if (plan.iteration.types?.length === 0) return storedHttpHandler;
  for (const type of valueAlternatives(plan.element)) {
    if (!isHttpHandler(type)) fail(arg, "http.compose requires handlers accepting an HTTP request and response");
    if (!type.storageSafe) fail(arg, "http.compose requires handlers with cycle-safe captures");
    requireStringTaskRejections(type.result, arg, "http.compose", fail);
  }
  return storedHttpHandler;
});

export const httpComposeBuiltin = { ...base, checkArguments([handlers], check) {
  const expected = handlers.kind === "array" ? arrayType(handlers.elements.map(() => httpHandlerContext)) : undefined;
  return [check(handlers, expected)];
} };
