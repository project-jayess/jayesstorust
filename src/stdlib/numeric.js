import { nullable } from "../semantic/value-types.js";

const numeric = (module, name, parameterTypes, returnType) => ({
  intrinsic: `${module}.${name}`, parameterTypes, returnType,
});

const extrema = (name) => ({
  ...numeric("math", name, ["number"], "number"), restType: "number",
});

export const mathBuiltins = new Map([
  ...["abs", "floor", "ceil", "round", "sin", "cos"].map((name) => [name, numeric("math", name, ["number"], "number")]),
  ["min", extrema("min")],
  ["max", extrema("max")],
  ["sqrt", numeric("math", "sqrt", ["number"], nullable("number"))],
  ["pow", numeric("math", "pow", ["number", "number"], "number")],
  ["atan2", numeric("math", "atan2", ["number", "number"], "number")],
]);

export const numberBuiltins = new Map([
  ...["isInteger", "isFinite"].map((name) => [name, numeric("number", name, ["any"], "boolean")]),
  ...["parseInt", "parseFloat"].map((name) => [name, numeric("number", name, ["string"], nullable("number"))]),
]);
