import { isNullableType } from "./value-types.js";

export function parameterStatements(parameters, actualTypes, variadic, cursorArguments) {
  const argument = (index, offset) => index < actualTypes.length
    ? { kind: "argument", type: actualTypes[index], cursorShapes: cursorArguments?.[index], index, offset }
    : { kind: "null", offset };
  return parameters.map(({ pattern, rest, fallback, receiver }, index) => {
    const { offset } = pattern;
    let value = argument(index, offset);
    if (rest && !variadic) {
      value = { kind: "array", offset, elements: actualTypes.slice(index).map((_, extra) => argument(index + extra, offset)) };
    } else if (fallback && (value.kind === "null" || value.type === "null")) {
      value = fallback;
    } else if (fallback && isNullableType(value.type)) {
      value = { kind: "binary", operator: "??", left: value, right: fallback, offset };
    }
    return {
      kind: pattern.kind === "identifier" ? "declaration" : "destructure",
      target: pattern, value, offset, mutable: !receiver,
    };
  });
}
