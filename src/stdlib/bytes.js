import { sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `bytes.${name}`, parameterTypes, returnType }];

const [, slice] = operation("slice", ["bytes", "number"], "bytes");
const [, sliceWithEnd] = operation("slice", ["bytes", "number", "number"], "bytes");
const [, secureEquals] = operation("secureEquals", ["bytes", "bytes"], "boolean");
secureEquals.dependency = { name: "subtle", alias: "jayess_subtle", location: { version: "=2.6.1" } };

export const bytesBuiltins = new Map([
  operation("fromUtf8", ["string"], "bytes"),
  ["fromArray", typedIntrinsic("bytes.fromArray", 1, ([type], [arg], fail) => {
    const numeric = type?.kind === "array" ? type.fields.every(([, field]) => field === "number")
      : ["sequence", "vector"].includes(type?.kind) && type.element === "number";
    if (!numeric) fail(arg, "bytes.fromArray requires an array of numbers");
    return "bytes";
  })],
  operation("toArray", ["bytes"], sequenceType("number")),
  operation("toUtf8", ["bytes"], "string"),
  operation("length", ["bytes"], "number"),
  operation("get", ["bytes", "number"], "number"),
  operation("set", ["bytes", "number", "number"], "bytes"),
  operation("fill", ["bytes", "number"], "bytes"),
  ["slice", { ...slice, overloads: new Map([[3, sliceWithEnd]]) }],
  operation("concat", ["bytes", "bytes"], "bytes"),
  operation("equals", ["bytes", "bytes"], "boolean"),
  ["secureEquals", secureEquals],
  operation("compare", ["bytes", "bytes"], "number"),
  operation("startsWith", ["bytes", "bytes"], "boolean"),
  operation("endsWith", ["bytes", "bytes"], "boolean"),
  operation("isBytes", ["any"], "boolean"),
]);

