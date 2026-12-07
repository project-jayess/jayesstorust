import { nullable, recordType, sequenceType } from "../semantic/value-types.js";

const fields = ["x", "y", "width", "height"];
const rectangle = recordType(fields.map((name) => [name, "number"]));
const rectangleInput = { projectedFields: fields.map((name) => ({ name, type: "number" })) };
const rectangles = sequenceType(rectangle);

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `layout.${name}`, parameterTypes, returnType }];

export const layoutBuiltins = new Map([
  operation("rect", fields.map(() => "number"), rectangle),
  operation("contains", [rectangleInput, "number", "number"], "boolean"),
  operation("intersect", [rectangleInput, rectangleInput], nullable(rectangle)),
  operation("inset", [rectangleInput, "number"], rectangle),
  operation("row", [rectangleInput, "number"], rectangles),
  operation("column", [rectangleInput, "number"], rectangles),
  operation("grid", [rectangleInput, "number", "number"], rectangles),
]);
