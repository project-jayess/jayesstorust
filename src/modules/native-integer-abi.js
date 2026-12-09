import { nullable } from "../semantic/value-types.js";

export function nativeIntegerAbi(descriptor) {
  const match = typeof descriptor === "string" && /^([iu])(8|16|32|64)(\?)?$/u.exec(descriptor);
  if (!match) return undefined;
  const [, sign, width, optional] = match;
  return {
    rustType: `${sign}${width}`,
    cType: `${sign === "u" ? "u" : ""}int${width}_t`,
    optional: Boolean(optional),
    wide: width === "64",
    valueType: optional ? nullable("number") : "number",
  };
}
