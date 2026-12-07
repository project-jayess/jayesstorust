import { recordType } from "../semantic/value-types.js";

const fields = ["red", "green", "blue", "alpha"];
const color = recordType(fields.map((name) => [name, "number"]));
const colorInput = { projectedFields: fields.map((name) => ({ name, type: "number" })) };

const operation = (name, parameterTypes, returnType = color) =>
  [name, { intrinsic: `color.${name}`, parameterTypes, returnType }];

export const colorBuiltins = new Map([
  operation("rgb", ["number", "number", "number"]),
  operation("rgba", ["number", "number", "number", "number"]),
  operation("parse", ["string"]),
  operation("toHex", [colorInput], "string"),
  operation("withAlpha", [colorInput, "number"]),
  operation("mix", [colorInput, colorInput, "number"]),
  operation("lighten", [colorInput, "number"]),
  operation("darken", [colorInput, "number"]),
]);
