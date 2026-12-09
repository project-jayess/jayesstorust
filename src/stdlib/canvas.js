import { imageBuiltins, rasterBuiltin, skiaDependency } from "./skia.js";
import { recordType } from "../semantic/value-types.js";
import { pathBuiltins } from "./canvas-paths.js";
import { curveBuiltins } from "./canvas-curves.js";
import { canvasTextBuiltins } from "./canvas-text.js";

const surface = "rasterSurface";
const dimensions = Array(4).fill("number");
const color = { projectedFields: ["red", "green", "blue", "alpha"].map((name) => ({ name, type: "number" })) };
const strokeOptions = { projectedFields: [{
  name: "strokeWidth", type: "number", default: { kind: "number", value: 1 },
}] };
const drawing = (symbol, parameterTypes) => ({
  rustPath: `crate::jayess_canvas_drawing::${symbol}`, dependency: skiaDependency, parameterTypes, returnType: surface,
});
const stroke = (symbol) => {
  const parameters = [surface, ...dimensions, color];
  return {
    ...drawing(symbol, parameters),
    overloads: new Map([[parameters.length + 1, drawing(`${symbol}_with_options`, [...parameters, strokeOptions])]]),
  };
};
const image = (name, implementation = name) => [name, imageBuiltins.get(implementation)];
const state = (name, symbol, extra = [], returnType = surface) => [name, {
  rustPath: `crate::jayess_canvas_state::${symbol}`, dependency: skiaDependency,
  parameterTypes: [surface, ...extra], returnType,
}];
const clip = recordType(["x", "y", "width", "height"].map((name) => [name, "number"]));
const point = ["number", "number"];
const area = [surface, ...dimensions, color];

export const canvasBuiltins = new Map([
  ...canvasTextBuiltins,
  ["create", rasterBuiltin("create_canvas", ["number", "number"], surface)],
  image("width"), image("height"), image("copy"), image("getPixel"),
  ["clear", drawing("clear", [surface, color])],
  ["drawPixel", drawing("draw_pixel", [surface, "number", "number", color])],
  ...["drawCanvas", "drawImage"].map((name) => [name, drawing("draw_image", [surface, surface, ...point])]),
  ...["fillRect", "fillRectAlpha"].map((name) => [name, drawing("fill_rect", area)]),
  image("savePng"), image("savePpm"), image("packImage"),
  ["fillEllipse", drawing("fill_ellipse", area)],
  ["drawLine", stroke("draw_line")],
  ["drawRect", stroke("draw_rect")],
  ["drawEllipse", stroke("draw_ellipse")],
  state("saveState", "save"), state("restoreState", "restore"),
  state("translate", "translate", point), state("scale", "scale", point),
  state("clipRect", "clip_rect", dimensions),
  state("pushClip", "push_clip", dimensions), state("popClip", "pop_clip"),
  state("currentClip", "current_clip", [], clip),
  ...pathBuiltins({ surface, color, strokeOptions, dependency: skiaDependency }),
  ...curveBuiltins({ surface, color, strokeOptions, dependency: skiaDependency }),
]);
