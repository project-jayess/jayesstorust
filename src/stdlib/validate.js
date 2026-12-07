import { isJsonValue } from "./json.js";
import { recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const schema = "validationSchema";
const operation = (name, parameters, result) =>
  [name, { intrinsic: `validate.${name}`, parameterTypes: parameters, returnType: result }];

function checked(name, arity, result) {
  return [name, typedIntrinsic(`validate.${name}`, arity, result)];
}

function shape(name) {
  return checked(name, 1, ([type], [arg], fail) => {
    if (type?.kind !== "record" || type.sparse || !type.fields.every(([, field]) => field === schema)) {
      fail(arg, `validate.${name} requires an object of validation schemas`);
    }
    return schema;
  });
}

function checkValue(name, result) {
  return checked(name, 2, ([type, value], args, fail) => {
    if (type !== schema) fail(args[0], `validate.${name} requires a validation schema`);
    if (!isJsonValue(value)) fail(args[1], `validate.${name} requires a JSON-compatible value`);
    return result(value);
  });
}

export const validateBuiltins = new Map([
  operation("isSchema", ["any"], "boolean"),
  ...["string", "number", "boolean", "array", "object"].map((name) => operation(name, [], schema)),
  ...["nullable", "optional", "arrayOf"].map((name) => operation(name, [schema], schema)),
  ...["objectOf", "strictObjectOf", "config"].map(shape),
  checked("oneOf", 1, ([type], [arg], fail) => {
    if (!valueAlternatives(type).every((member) =>
      ["array", "sequence", "vector", "jsonValue"].includes(member?.kind ?? member) && isJsonValue(member))) {
      fail(arg, "validate.oneOf requires an array of JSON-compatible choices");
    }
    return schema;
  }),
  checkValue("validate", (value) => recordType([
    ["ok", "boolean"], ["value", value], ["errors", sequenceType("string")],
  ])),
  checkValue("assertValid", (value) => value),
]);
