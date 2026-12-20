import { requireType } from "../semantic/check-expression.js";
import { isFunctionType, nullable, sameType } from "../semantic/value-types.js";
import { httpReply } from "./http-server.js";
import { isJsonValue } from "./json.js";
import { isStringRecord, stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { requireStringTaskRejections } from "../semantic/task-rejections.js";

function checkProducer(value, bodyType, node, fail) {
  if (value.parameters.length !== 0 || value.result?.kind !== "asyncTask" ||
      !sameType(value.result.result, nullable(bodyType))) {
    fail(node, `HTTP stream producers require a zero-argument callable returning a task of ${bodyType} or null`);
  }
  if (!value.storageSafe) fail(node, "HTTP stream producers require cycle-safe captures");
  requireStringTaskRejections(value.result, node, "HTTP stream producers", fail);
}

export function sendHttp(name, arity, receiver = httpReply, operation = `http.send.${name}`) {
  const stream = name.endsWith("Stream");
  return typedIntrinsic(operation, arity, ([reply, value, options, chunk], args, fail) => {
    requireType(reply, receiver, args[0], "HTTP response operations", fail);
    if (name === "sendJson") {
      if (!isJsonValue(value)) fail(args[1], "http.sendJson requires a JSON-compatible value");
    } else {
      const bodyType = name.startsWith("sendBytes") ? "bytes" : "string";
      if (stream && isFunctionType(value)) {
        checkProducer(value, bodyType, args[1], fail);
      } else if (!(stream && ["fileReadStream", "subprocessStream"].includes(value))) {
        requireType(value, bodyType, args[1], "HTTP response bodies", fail);
      }
    }
    if (arity >= 3) {
      const supported = {
        status: (type) => type === "number",
        headers: (type) => isStringRecord(type) || sameType(type, stringDictionary),
        contentType: (type) => type === "string",
      };
      if (options?.kind !== "record" || options.sparse) fail(args[2], "HTTP send options require a fixed object");
      for (const [field, type] of options.fields) {
        if (!Object.hasOwn(supported, field) || !supported[field](type)) fail(args[2], `Invalid HTTP send option '${field}'`);
      }
    }
    if (arity === 4) requireType(chunk, "number", args[3], "HTTP stream chunk sizes", fail);
    return stream ? { kind: "asyncTask", result: "null" } : "null";
  });
}

const buffered = ["sendText", "sendBytes", "sendJson", "sendFile"].map((name) => [
  name, { ...sendHttp(name, 2), overloads: new Map([[3, sendHttp(name, 3)]]) },
]);

function shortcut(name, ...parameters) {
  return { intrinsic: `http.send.${name}`, parameterTypes: [httpReply, ...parameters], returnType: "null" };
}

export const httpSendBuiltins = [
  ...buffered,
  ...["sendTextStream", "sendBytesStream"].map((name) =>
    [name, { ...sendHttp(name, 2), overloads: new Map([[3, sendHttp(name, 3)], [4, sendHttp(name, 4)]]) }]),
  ["notFound", { ...shortcut("notFound"), overloads: new Map([[2, shortcut("notFound", "string")]]) }],
  ["redirect", { ...shortcut("redirect", "string"), overloads: new Map([[3, shortcut("redirect", "string", "number")]]) }],
];
