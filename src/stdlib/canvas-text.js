import { nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { skiaDependency } from "./skia.js";

const surface = "rasterSurface";
const number = "number";
const record = (...names) => recordType(names.map((name) => [name, number]));
const options = (fields) => ({ allowNull: true, projectedFields: fields });
const color = { name: "color", type: nullable(record("red", "green", "blue", "alpha")), default: { kind: "null" } };
const string = (name, value) => ({ name, type: "string", default: { kind: "string", value } });
const selection = [
  { name: "font", type: nullable("fontHandle"), default: { kind: "null" } },
  string("fontFamily", ""),
];
const bounds = { projectedFields: ["x", "y", "width", "height"].map((name) => ({ name, type: number })) };
const boxMetrics = recordType([
  ["width", number], ["height", number], ["lines", sequenceType("string")],
  ["lineWidths", sequenceType(number)], ["lineHeight", number],
]);

function withOptions(symbol, parameters, fields, returnType = surface) {
  const native = (symbol, parameterTypes) => ({
    rustPath: `crate::jayess_canvas_text::${symbol}`, dependency: skiaDependency, parameterTypes, returnType,
  });
  return { ...native(`${symbol}_default`, parameters),
    overloads: new Map([[parameters.length + 1, native(symbol, [...parameters, options(fields)])]]) };
}

export const canvasTextBuiltins = [
  ["measureText", withOptions("measure", [surface, "string"], selection, record("width", "height"))],
  ["measureTextBox", withOptions("measure_box", [surface, "string", bounds], selection, boxMetrics)],
  ["text", withOptions("text", [surface, "string", number, number], [...selection, color])],
  ["drawTextBox", withOptions("draw_box", [surface, "string", bounds], [
    ...selection, color, string("horizontal", "left"), string("vertical", "top"),
  ])],
];
