import { canAssign, isRecordType, nullable, sameType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function resultHelper(name, requiresStderr) {
  return [name, typedIntrinsic(`subprocess.${name}`, 1, ([result], [node], fail) => {
    if (!isRecordType(result) || result.sparse) fail(node, "Expected a subprocess completion record");
    const fields = new Map(result.fields);
    if (!fields.has("exitCode") || !canAssign(fields.get("exitCode"), nullable("number")) ||
        !sameType(fields.get("killed"), "boolean")) {
      fail(node, "Subprocess result requires a numeric or null exitCode and a boolean killed field");
    }
    if (requiresStderr && !sameType(fields.get("stderr"), "string")) {
      fail(node, "Subprocess result requires a string stderr field");
    }
    return requiresStderr ? result : "boolean";
  })];
}

export const subprocessResultBuiltins = [
  resultHelper("ok", false),
  resultHelper("requireSuccess", true),
];
