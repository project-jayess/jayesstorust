import { nullable } from "../semantic/value-types.js";
import { httpRequestArgument } from "./http-server.js";
import { stringDictionary } from "./string-dictionary.js";

const limits = { projectedFields: [
  { name: "maxBytes", type: "number", default: { kind: "number", value: Number.MAX_SAFE_INTEGER } },
] };

const operation = (name, returnType, ...extra) => ({
  intrinsic: `http.serverRequest.${name}`, parameterTypes: [httpRequestArgument, ...extra], returnType,
});

function collect(name, result) {
  return [name, { ...operation(name, result), overloads: new Map([[2, operation(name, result, limits)]]) }];
}

export const requestFieldBuiltins = [
  ...["method", "path", "url", "pathname"].map((name) => [name, operation(name, "string")]),
  ["headers", operation("headers", stringDictionary)],
  ["params", operation("params", stringDictionary)],
  ["header", operation("header", nullable("string"), "string")],
  ["query", operation("query", stringDictionary)],
  ["queryParam", operation("queryParam", nullable("string"), "string")],
  ["body", operation("body", "bytes")],
  collect("bodyBytes", "bytes"),
  collect("bodyText", "string"),
  collect("collectBody", "bytes"),
];
