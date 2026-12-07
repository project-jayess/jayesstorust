import { canAssign, nullable } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { httpReply, httpRequest } from "./http-server.js";

export const cookieOptions = new Map([
  ["path", "string"], ["domain", "string"], ["maxAge", "number"], ["expires", "string"],
  ["httpOnly", "boolean"], ["secure", "boolean"], ["sameSite", "string"],
]);

function serialize(name, response) {
  const offset = Number(response);
  return typedIntrinsic(`cookie.${name}`, 3 + offset, (types, nodes, fail) => {
    if (response) requireType(types[0], httpReply, nodes[0], "Cookie responses", fail);
    const [name, value, options] = types.slice(offset);
    const args = nodes.slice(offset);
    requireType(name, "string", args[0], "Cookie names", fail);
    requireType(value, "string", args[1], "Cookie values", fail);
    if (options?.kind !== "record" || options.sparse) fail(args[2], "cookie.serialize requires a fixed options object");
    for (const [key, type] of options.fields) {
      const expected = cookieOptions.get(key);
      if (!expected) fail(args[2], `Unknown cookie option '${key}'`);
      requireType(type, expected, args[2], `Cookie option '${key}' values`, fail);
    }
    return response ? "null" : "string";
  });
}

export const cookieBuiltins = new Map([
  ["parse", typedIntrinsic("cookie.parse", 1, ([type], [arg], fail) => {
    if (!canAssign(type, nullable("string"))) fail(arg, "cookie.parse requires a string or null header");
    return stringDictionary;
  })],
  ["serialize", serialize("serialize", false)],
  ["get", { intrinsic: "cookie.get", parameterTypes: [httpRequest, "string"], returnType: nullable("string") }],
  ["set", serialize("set", true)],
]);
