import { recordType, sequenceType } from "../semantic/value-types.js";
import { stringDictionary } from "./string-dictionary.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const strings = sequenceType("string");
const parsed = recordType([["flags", strings], ["options", stringDictionary], ["positionals", strings]]);
const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `cli.${name}`, parameterTypes, returnType }];

export const cliBuiltins = new Map([
  ["parse", typedIntrinsic("cli.parse", 1, ([type], [arg], fail) => {
    const strings = type?.kind === "array" ? type.fields.every(([, item]) => item === "string")
      : ["sequence", "vector"].includes(type?.kind) && type.element === "string";
    if (!strings) fail(arg, "CLI arguments require an array of strings");
    return parsed;
  })],
  operation("parseArgv", [], parsed),
  operation("flag", [parsed, "string"], "boolean"),
  operation("option", [parsed, "string", "string"], "string"),
  operation("positional", [parsed, "number", "string"], "string"),
]);
