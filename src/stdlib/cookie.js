import { canAssign, nullable } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { httpReply, httpRequestArgument } from "./http-server.js";

export const cookieOptions = new Map([
  ["path", "string"], ["domain", "string"], ["maxAge", "number"], ["expires", "string"],
  ["httpOnly", "boolean"], ["secure", "boolean"], ["sameSite", "string"],
]);

export function checkCookieOptions(options, node, fail, operation = "cookie.serialize") {
  if (options?.kind !== "record" || options.sparse) fail(node, `${operation} requires a fixed options object`);
  for (const [key, type] of options.fields) {
    const expected = cookieOptions.get(key);
    if (!expected) fail(node, `Unknown cookie option '${key}'`);
    requireType(type, expected, node, `Cookie option '${key}' values`, fail);
  }
}

function serialize(name, response) {
  const offset = Number(response);
  return typedIntrinsic(`cookie.${name}`, 3 + offset, (types, nodes, fail) => {
    if (response) requireType(types[0], httpReply, nodes[0], "Cookie responses", fail);
    const [name, value, options] = types.slice(offset);
    const args = nodes.slice(offset);
    requireType(name, "string", args[0], "Cookie names", fail);
    requireType(value, "string", args[1], "Cookie values", fail);
    checkCookieOptions(options, args[2], fail);
    return response ? "null" : "string";
  });
}

export const cookieBuiltins = new Map([
  ["parse", typedIntrinsic("cookie.parse", 1, ([type], [arg], fail) => {
    if (!canAssign(type, nullable("string"))) fail(arg, "cookie.parse requires a string or null header");
    return stringDictionary;
  })],
  ["serialize", serialize("serialize", false)],
  ["get", { intrinsic: "cookie.get", parameterTypes: [httpRequestArgument, "string"], returnType: nullable("string") }],
  ["set", serialize("set", true)],
]);
