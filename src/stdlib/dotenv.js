import { requireType } from "../semantic/check-expression.js";
import { isStringRecord, stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const dotenvBuiltins = new Map([
  ["parse", { intrinsic: "dotenv.parse", parameterTypes: ["string"], returnType: stringDictionary }],
  ["stringify", typedIntrinsic("dotenv.stringify", 1, ([source], [arg], fail) => {
    if (!isStringRecord(source)) requireType(source, stringDictionary, arg, "Dotenv values", fail);
    return "string";
  })],
]);
