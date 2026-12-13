import { codecDependency, sceneImageSupport, skiaDependency } from "./skia.js";
import { sceneQueryBuiltins } from "./scene-query.js";
import { sceneEventBuiltins } from "./scene-events.js";
import { recordType, sequenceType } from "../semantic/value-types.js";

const xmlDependency = {
  name: "roxmltree", alias: "roxmltree", location: { version: "=0.21.1" },
  support: [...sceneImageSupport, ...[
    "xml-tree", "skia-scene", "scene-data", "scene-model", "scene-paint", "scene-attributes",
    "scene-layout", "scene-size", "scene-alignment", "scene-flex", "scene-anchor",
    "scene-geometry", "scene-hit-geometry", "scene-points", "scene-shape",
    "scene-shape-model", "scene-style", "scene-gradient", "scene-shadow", "scene-image", "scene-playback",
    "scene-input", "scene-interaction", "scene-pointer", "scene-bindings", "scene-control-focus", "scene-focus-api", "scene-frames",
    "scene-text", "scene-text-font", "scene-text-lines", "scene-text-layout", "scene-text-options", "scene-text-presentation",
    "scene-text-focus", "scene-text-edit", "scene-text-history", "scene-caret-follow",
    "scene-viewport", "scene-views", "scene-bars", "scene-scroll-state", "scene-reveal",
    "scene-scroll-copy", "scene-render-stats",
  ].map((name) => ({
    module: `jayess_${name.replaceAll("-", "_")}`,
    source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
  }))],
};
const segmentationDependency = {
  name: "unicode-segmentation", alias: "unicode-segmentation", location: { version: "=1.13.3" },
};
const sceneDependencies = [skiaDependency, codecDependency, xmlDependency, segmentationDependency];
export const sceneMarkupRuntime = { dependencies: sceneDependencies };

const scene = "skiaScene";
const surface = "rasterSurface";
const attributeEdit = recordType(["id", "name", "value"].map((name) => [name, "string"]));
const native = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_skia_scene::${symbol}`,
  dependencies: sceneDependencies, parameterTypes, returnType,
});
const variants = new Map([
  [surface, "crate::jayess_scene_image::ImageInput::Raster"],
  ["skiaAnimation", "crate::jayess_scene_image::ImageInput::animation"],
]);
const imageOptions = { projectedFields: [{ name: "images", type: { recordEntries: { variants } } }] };
function markupOperation(symbol, options, returnType) {
  const plain = native(symbol, ["string", ...options], returnType);
  return {
    ...plain,
    specializeNative([input]) {
      if (input === "interactiveMarkup" || input?.kind === "union") {
        return native(`${symbol}_bound`, [{ sceneMarkup: true }, ...options], returnType);
      }
      return plain;
    },
  };
}

const withImages = (symbol, returnType) => ({
  ...markupOperation(symbol, [], returnType),
  overloads: new Map([[2, markupOperation(`${symbol}_with_images`, [imageOptions], returnType)]]),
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
  ["patchScene", {
    ...native("patch", [surface, sequenceType(attributeEdit)], "boolean"),
    rustPath: "crate::jayess_scene_attributes::patch",
  }],
  ["tickAnimations", native("tick_animations", [surface, "number"], "boolean")],
  ["setSceneImage", {
    ...native("set_scene_image", [surface, "string", surface], "boolean"),
    rustPath: "crate::jayess_scene_update_image::set_scene_image",
    runtimeSupport: [{ module: "jayess_scene_update_image", source: new URL("../rust/runtime/scene-update-image.rs", import.meta.url) }],
  }],
  ["sceneRenderStats", {
    ...native("read", [surface], recordType(
      ["fullRedraws", "dirtyRedraws", "scrollCopies"].map((name) => [name, "number"]),
    )),
    rustPath: "crate::jayess_scene_render_stats::read",
  }],
]);
