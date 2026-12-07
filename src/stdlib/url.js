import { canAssign, nullable, recordType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const urlFields = ["scheme", "host", "path", "query", "fragment"];
const parts = recordType(urlFields.map((name) => [name, "string"]));
const operation = (name, parameterTypes, returnType = "string") =>
  [name, { intrinsic: `url.${name}`, parameterTypes, returnType }];

export const urlBuiltins = new Map([
  operation("parse", ["string"], parts),
  operation("joinPath", ["string", "string"]),
  operation("getQuery", ["string", "string"], nullable("string")),
  operation("setQuery", ["string", "string", "string"]),
  ["format", typedIntrinsic("url.format", 1, ([type], [arg], fail) => {
    if (type?.kind !== "record") fail(arg, "url.format requires a URL parts object");
    for (const [name, field] of type.fields) {
      if (urlFields.includes(name) && !canAssign(field, nullable("string"))) {
        fail(arg, `url.format requires a string or null '${name}' field`);
      }
    }
    return "string";
  })],
]);
