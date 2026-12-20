import { functionType, sameType } from "../semantic/value-types.js";
import { httpRequestArgument } from "./http-server.js";
import { expressTransportDependencies } from "./express-transport-dependencies.js";
import { capStdDependency } from "./cap-std-dependency.js";
import { staticHandler } from "./http-static.js";
import { expressHandlerParameters, expressLayers } from "./express-handlers.js";
import { expressListen } from "./express-listen.js";
import { expressResponses } from "./express-response.js";
import { expressContextMethods } from "./express-context.js";
import { expressGetHeader, expressRequest } from "./express-request.js";
import { expressMiddleware } from "./express-middleware.js";
import { expressUpload } from "./express-upload.js";

export function expressMethod(type, method) {
  if (type === "expressReply") return expressResponses.get(method);
  if (type === "expressContext") return expressContextMethods.get(method);
  if (type === "expressSession") {
    if (method === "regenerate" || method === "destroy") {
      return { intrinsic: `express.session.${method}`, parameterTypes: [], returnType: "null" };
    }
    return expressContextMethods.get(method);
  }
  if (method === "get" && sameType(type, expressRequest)) return expressGetHeader;
  if (type === "expressApp") {
    if (method === "listen") return expressListen;
    if (method === "close") return { intrinsic: "express.app.close", parameterTypes: [], returnType: "null" };
  }
  if (type === "expressApp" || type === "expressRouter") return expressLayers.get(method);
}

const zero = (name, returnType) => ({
  intrinsic: `express.${name}`, parameterTypes: [], returnType, dependencies: expressTransportDependencies,
});
const app = zero("create", "expressApp");
const staticFiles = (arity) => staticHandler(arity, "express.serveStatic",
  functionType(expressHandlerParameters, "null", true), [capStdDependency, ...expressTransportDependencies]);

export const expressBuiltins = new Map([
  ["default", app], ["express", app],
  ["Router", zero("router", "expressRouter")],
  ["json", zero("json", "expressBodyParser")], ["urlencoded", zero("urlencoded", "expressBodyParser")],
  ["serveStatic", { ...staticFiles(1), overloads: new Map([[2, staticFiles(2)]]) }],
  ["bodyJson", { intrinsic: "express.bodyJson", parameterTypes: [httpRequestArgument], returnType: "jsonValue" }],
  ["multipart", expressUpload],
  ...expressMiddleware,
]);
