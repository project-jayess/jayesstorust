import { isJsonValue } from "./json.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { sendHttp } from "./http-send.js";

function response(method, parameterTypes, returnType = "null") {
  return { intrinsic: `express.reply.${method}`, parameterTypes, returnType };
}

function stream(name, httpName) {
  const overload = (arity) => {
    const target = sendHttp(httpName, arity + 1, "expressReply", `express.reply.${name}`);
    return { parameterTypes: target.parameterTypes.slice(1), resolveIntrinsic(types, args, fail) {
      return { ...target.resolveIntrinsic(["expressReply", ...types], [undefined, ...args], fail), returnType: "null" };
    } };
  };
  return { ...overload(1), overloads: new Map([[2, overload(2)], [3, overload(3)]]) };
}

export const expressResponses = new Map([
  ["status", response("status", ["number"], "expressReply")],
  ["set", response("set", ["string", "string"], "expressReply")],
  ["end", response("end", [])],
  ["redirect", { ...response("redirect", ["string"]), overloads: new Map([[2, response("redirect", ["number", "string"])]]) }],
  ["sendFile", response("sendFile", ["string"])],
  ["stream", stream("stream", "sendBytesStream")],
  ["streamText", stream("streamText", "sendTextStream")],
  ["send", typedIntrinsic("express.reply.send", 1, ([type], args, fail) => {
    if (type !== "string" && type !== "bytes") fail(args[0], "Express send requires text or bytes");
    return "null";
  })],
  ["json", typedIntrinsic("express.reply.json", 1, ([type], args, fail) => {
    if (!isJsonValue(type)) fail(args[0], "Express json requires a JSON-compatible value");
    return "null";
  })],
]);
