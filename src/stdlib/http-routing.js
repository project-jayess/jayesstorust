import { iterationPlan } from "../semantic/check-iteration.js";
import { requireType } from "../semantic/check-expression.js";
import { nullable, recordType, sameType, sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";
import { httpReply, httpRequestArgument } from "./http-server.js";
import { httpHandlerContext, isHttpHandler, storedHttpHandler } from "./http-handler.js";

export const routeType = recordType([
  ["method", "string"], ["path", "string"], ["handler", storedHttpHandler],
]);
const router = sequenceType(routeType);

const route = typedIntrinsic("http.routing.route", 3, ([method, path, callback], args, fail) => {
  requireType(method, "string", args[0], "Route methods", fail);
  requireType(path, "string", args[1], "Route paths", fail);
  if (!isHttpHandler(callback)) {
    fail(args[2], "Route handler must accept an HTTP request and response");
  }
  if (!callback.storageSafe) fail(args[2], "Route handlers require cycle-safe captures");
  requireStringTaskRejections(callback.result, args[2], "HTTP route handlers", fail);
  return routeType;
});

export const httpRoutingBuiltins = [
  ["route", { ...route, checkArguments([method, path, callback], check) {
    return [check(method), check(path), check(callback, httpHandlerContext)];
  } }],
  ["router", typedIntrinsic("http.routing.router", 1, ([routes], [arg], fail) => {
    const shape = ["array", "sequence", "vector"].includes(routes?.kind) && iterationPlan("of", routes);
    if (!shape || (shape.iteration.types?.length !== 0 && !sameType(shape.element, routeType))) {
      fail(arg, "http.router requires an array of routes");
    }
    return router;
  })],
  ["match", { intrinsic: "http.routing.match", parameterTypes: [router, httpRequestArgument], returnType: nullable(routeType) }],
  ["handle", { intrinsic: "http.routing.handle", parameterTypes: [router, httpRequestArgument, httpReply], returnType: "null" }],
];
