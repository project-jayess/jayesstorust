import { recordType } from "../semantic/value-types.js";

const operation = (name, parameterTypes, returnType = "string") =>
  [name, { intrinsic: `path.${name}`, parameterTypes, returnType }];
const variadic = (name) =>
  [name, { intrinsic: `path.${name}`, parameterTypes: [], restType: "string", returnType: "string" }];

const partNames = ["root", "dir", "base", "ext", "name"];
const parts = recordType(partNames.map((name) => [name, "string"]));
const formatParts = { projectedFields: partNames.map((name) => ({
  name, type: "string", default: { kind: "string", value: "" },
})) };

export const pathBuiltins = new Map([
  variadic("join"),
  variadic("resolve"),
  operation("relative", ["string", "string"]),
  operation("normalize", ["string"]),
  operation("dirname", ["string"]),
  operation("basename", ["string"]),
  operation("extname", ["string"]),
  operation("isAbsolute", ["string"], "boolean"),
  operation("separator", []),
  operation("delimiter", []),
  operation("parse", ["string"], parts),
  operation("format", [formatParts]),
]);
