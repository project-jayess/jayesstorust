import { recordType, sameType } from "../semantic/value-types.js";
import { isStringRecord, stringDictionary } from "./string-dictionary.js";
import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireType } from "../semantic/check-expression.js";
import { httpServerBuiltins } from "./http-server.js";
import { requestFieldBuiltins } from "./http-request-fields.js";
import { httpSendBuiltins } from "./http-send.js";
import { httpRoutingBuiltins } from "./http-routing.js";
import { httpComposeBuiltin } from "./http-compose.js";
import { httpStaticBuiltins } from "./http-static.js";
import { httpSignedCookieBuiltins } from "./http-signed-cookies.js";

export const httpResponse = recordType([["statusCode", "number"], ["headers", stringDictionary], ["body", "bytes"]]);
const dependency = { name: "ureq", alias: "jayess_ureq",
  location: { version: "=3.6.0", "default-features": false, features: ["native-tls"] } };
const requestResult = { kind: "asyncTask", result: httpResponse };

function checkRequest([options], [arg], fail) {
  if (options?.kind !== "record" || options.sparse) fail(arg, "http.request requires a fixed options object");
  if (!options.fields.some(([name]) => name === "url")) fail(arg, "http.request requires a url field");
  for (const [name, type] of options.fields) {
    const supported = {
      url: () => type === "string",
      method: () => type === "string",
      timeoutMillis: () => type === "number",
      body: () => type === "string" || type === "bytes",
      headers: () => isStringRecord(type) || sameType(type, stringDictionary),
      tls: () => type?.kind === "record" && !type.sparse && type.fields.every(([key, field]) =>
        key === "trustAnchors" && (field?.kind === "array" && field.fields.length > 0 && field.fields.every(([, item]) => item === "string") ||
          ["sequence", "vector"].includes(field?.kind) && field.element === "string")),
    };
    if (!Object.hasOwn(supported, name) || !supported[name]()) fail(arg, `http.request has an invalid '${name}' option`);
  }
  return requestResult;
}

function requestOperation(name, parameters) {
  const request = typedIntrinsic(`http.${name}`, 1 + parameters.length, (types, args, fail) => {
    const result = checkRequest(types, args, fail);
    parameters.forEach((expected, index) =>
      requireType(types[index + 1], expected, args[index + 1], "HTTP request controls", fail));
    return result;
  });
  return [name, { ...request, resolveIntrinsic(types, args, fail) {
    return { ...request.resolveIntrinsic(types, args, fail), dependency };
  } }];
}
const operation = (name, type, returnType) =>
  [name, { intrinsic: `http.${name}`, parameterTypes: [type], returnType }];

export const httpBuiltins = new Map([
  ...httpServerBuiltins,
  ...requestFieldBuiltins,
  ...httpSendBuiltins,
  ...httpRoutingBuiltins,
  ["compose", httpComposeBuiltin],
  ...httpStaticBuiltins,
  ...httpSignedCookieBuiltins,
  requestOperation("request", []),
  requestOperation("requestWithTimeout", ["number"]),
  requestOperation("requestWithCancellation", ["cancellationToken"]),
  requestOperation("requestWithTimeoutAndCancellation", ["number", "cancellationToken"]),
  operation("text", httpResponse, "string"),
  operation("bytes", httpResponse, "bytes"),
  operation("json", httpResponse, "jsonValue"),
  operation("textBody", "string", "string"),
  operation("bytesBody", "bytes", "bytes"),
  ["jsonBody", typedIntrinsic("http.jsonBody", 1, ([type], [arg], fail) => {
    if (!isJsonValue(type)) fail(arg, "http.jsonBody requires a JSON-compatible value");
    return "string";
  })],
]);
