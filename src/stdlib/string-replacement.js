import { requireType } from "../semantic/check-expression.js";
import { regexDependency } from "./regex.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export function stringReplacement(name) {
  const operation = typedIntrinsic(`string.${name}`, 3, (types, args, fail) => {
    requireType(types[0], "string", args[0], "Replacement inputs", fail);
    if (types[1] !== "regexHandle") requireType(types[1], "string", args[1], "Replacement patterns", fail);
    requireType(types[2], "string", args[2], "Replacement values", fail);
    return "string";
  });
  return [name, { ...operation, resolveIntrinsic(types, args, fail) {
    const target = operation.resolveIntrinsic(types, args, fail);
    if (types[1] === "regexHandle") return { ...target, intrinsic: `string.regex.${name}`, dependency: regexDependency };
    return target;
  } }];
}
