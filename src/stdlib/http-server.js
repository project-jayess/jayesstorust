import { canAssign, functionType, isFunctionType, recordType } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { checkServerOptions } from "./http-server-options.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";

export const httpRequest = recordType([
  ["method", "string"], ["url", "string"], ["headers", stringDictionary], ["body", "bytes"], ["params", stringDictionary],
]);
export const httpReply = "httpReply";
const server = "httpServer";
const dependency = {
  name: "tiny_http", alias: "jayess_tiny_http", location: { version: "=0.12.0", features: ["ssl-rustls"] },
};
const pemDependency = { name: "rustls-pemfile", alias: "jayess_rustls_pemfile", location: { version: "=1.0.4" } };

function createServer(arity) {
  const base = typedIntrinsic("http.createServer", arity, ([handler, options], [node, settings], fail) => {
    if (!isFunctionType(handler) || handler.parameters.length !== 2 ||
      !canAssign(httpRequest, handler.parameters[0]) || !canAssign(httpReply, handler.parameters[1])) {
      fail(node, "http.createServer requires a callback accepting a request and response");
    }
    if (!handler.storageSafe) fail(node, "http.createServer requires a callback with cycle-safe captures");
    requireStringTaskRejections(handler.result, node, "http.createServer", fail);
    if (arity === 2) checkServerOptions(options, settings, fail);
    return server;
  });
  return {
    ...base,
    checkArguments([handler, ...settings], check) {
      return [check(handler, functionType([httpRequest, httpReply], "null")), ...settings.map((arg) => check(arg))];
    },
    resolveIntrinsic(types, args, fail) {
      const target = base.resolveIntrinsic(types, args, fail);
      return { ...target, dependencies: types[1]?.fields.some(([name]) => name === "tls")
        ? [dependency, pemDependency] : [dependency] };
    },
  };
}

const operation = (name, parameterTypes, returnType = "null") =>
  [name, { intrinsic: `http.${name}`, parameterTypes, returnType }];

function responseBody(name, arity) {
  return typedIntrinsic(`http.${name}`, arity, ([response, body], args, fail) => {
    requireType(response, httpReply, args[0], "HTTP response operations", fail);
    if (arity === 2 && body !== "bytes") requireType(body, "string", args[1], "HTTP response bodies", fail);
    return "null";
  });
}

export const httpServerBuiltins = new Map([
  ["createServer", { ...createServer(1), overloads: new Map([[2, createServer(2)]]) }],
  ["dispatch", { intrinsic: "http.dispatch", parameterTypes: [server],
    returnType: { kind: "asyncTask", result: "null" }, dependency }],
  ["localPort", { intrinsic: "http.localPort", parameterTypes: [server], returnType: "number", dependency }],
  operation("state", [server], "string"),
  operation("close", [server]),
  operation("getStatus", [httpReply], "number"),
  operation("setStatus", [httpReply, "number"]),
  operation("setHeader", [httpReply, "string", "string"]),
  ["write", responseBody("write", 2)],
  ["end", { ...responseBody("end", 1), overloads: new Map([[2, responseBody("end", 2)]]) }],
]);
