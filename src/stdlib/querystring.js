import { nullable } from "../semantic/value-types.js";
import { requireType } from "../semantic/check-expression.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { isStringRecord, stringDictionary as dictionary } from "./string-dictionary.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `querystring.${name}`, parameterTypes, returnType }];

export const querystringBuiltins = new Map([
  operation("parse", ["string"], dictionary),
  operation("get", [dictionary, "string"], nullable("string")),
  operation("has", [dictionary, "string"], "boolean"),
  operation("set", [dictionary, "string", "string"], dictionary),
  ["stringify", typedIntrinsic("querystring.stringify", 1, ([source], [arg], fail) => {
    if (isStringRecord(source)) return "string";
    requireType(source, dictionary, arg, "Query string values", fail);
    return "string";
  })],
]);
