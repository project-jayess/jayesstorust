import { skiaDependency } from "./skia.js";
import { sceneQueryBuiltins } from "./scene-query.js";
import { sceneEventBuiltins } from "./scene-events.js";
import { recordType } from "../semantic/value-types.js";

const xmlDependency = {
  name: "roxmltree", alias: "roxmltree", location: { version: "=0.21.1" },
  support: [
    "xml-tree", "skia-scene", "scene-data", "scene-model", "scene-paint",
    "scene-layout", "scene-size", "scene-alignment", "scene-flex",
    "scene-geometry", "scene-hit-geometry", "scene-points", "scene-shape",
    "scene-shape-model", "scene-style", "scene-shadow", "scene-image", "scene-playback",
    "scene-input", "scene-interaction", "scene-pointer",
    "scene-text", "scene-text-font", "scene-text-lines", "scene-text-layout", "scene-text-options",
    "scene-text-focus", "scene-text-edit", "scene-text-history", "scene-caret-follow",
    "scene-viewport", "scene-views", "scene-bars", "scene-scroll-state",
    "scene-scroll-copy", "scene-render-stats",
  ].map((name) => ({
    module: `jayess_${name.replaceAll("-", "_")}`,
    source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
  })),
};
const segmentationDependency = {
  name: "unicode-segmentation", alias: "unicode-segmentation", location: { version: "=1.13.3" },
};
const sceneDependencies = [skiaDependency, xmlDependency, segmentationDependency];

const scene = "skiaScene";
const surface = "rasterSurface";
const native = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_skia_scene::${symbol}`,
  dependencies: sceneDependencies, parameterTypes, returnType,
});
const variants = new Map([
  [surface, "crate::jayess_scene_image::ImageInput::Raster"],
  ["skiaAnimation", "crate::jayess_scene_image::ImageInput::animation"],
]);
const imageOptions = { projectedFields: [{ name: "images", type: { recordEntries: { variants } } }] };
const withImages = (symbol, returnType) => ({
  ...native(symbol, ["string"], returnType),
  overloads: new Map([[2, native(`${symbol}_with_images`, ["string", imageOptions], returnType)]]),
});

export const sceneBuiltins = new Map([
  ...sceneQueryBuiltins(sceneDependencies),
  ...sceneEventBuiltins(sceneDependencies),
  ["packXml", {
    rustPath: "std::rc::Rc::<str>::from", parameterTypes: ["string"], returnType: "string",
    assetArgument: { index: 0, kind: "xml" },
  }],
  ["isScene", { intrinsic: "canvas.isScene", parameterTypes: ["any"], returnType: "boolean" }],
  ["parseScene", withImages("parse_scene", scene)],
  ["drawScene", native("draw_scene", [surface, scene], surface)],
  ["renderScene", withImages("render_scene", surface)],
  ["setAttribute", native("set_attribute", [surface, "string", "string", "string"], "boolean")],
  ["setAttributes", native("set_attributes", [surface, "string", { recordEntries: "string" }], "boolean")],
  ["tickAnimations", native("tick_animations", [surface, "number"], "boolean")],
  ["sceneRenderStats", {
    ...native("read", [surface], recordType(
      ["fullRedraws", "dirtyRedraws", "scrollCopies"].map((name) => [name, "number"]),
    )),
    rustPath: "crate::jayess_scene_render_stats::read",
  }],
]);
