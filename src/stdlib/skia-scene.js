import { skiaDependency } from "./skia.js";

const xmlDependency = {
  name: "roxmltree", alias: "roxmltree", location: { version: "=0.21.1" },
  support: [
    { module: "jayess_xml_tree", source: new URL("../rust/runtime/xml-tree.rs", import.meta.url) },
    { module: "jayess_skia_scene", source: new URL("../rust/runtime/skia-scene.rs", import.meta.url) },
    { module: "jayess_scene_geometry", source: new URL("../rust/runtime/scene-geometry.rs", import.meta.url) },
    { module: "jayess_scene_model", source: new URL("../rust/runtime/scene-model.rs", import.meta.url) },
    { module: "jayess_scene_paint", source: new URL("../rust/runtime/scene-paint.rs", import.meta.url) },
    { module: "jayess_scene_points", source: new URL("../rust/runtime/scene-points.rs", import.meta.url) },
    { module: "jayess_scene_shape", source: new URL("../rust/runtime/scene-shape.rs", import.meta.url) },
    { module: "jayess_scene_shape_model", source: new URL("../rust/runtime/scene-shape-model.rs", import.meta.url) },
    { module: "jayess_scene_style", source: new URL("../rust/runtime/scene-style.rs", import.meta.url) },
    { module: "jayess_scene_shadow", source: new URL("../rust/runtime/scene-shadow.rs", import.meta.url) },
    { module: "jayess_scene_layout", source: new URL("../rust/runtime/scene-layout.rs", import.meta.url) },
    { module: "jayess_scene_size", source: new URL("../rust/runtime/scene-size.rs", import.meta.url) },
    { module: "jayess_scene_alignment", source: new URL("../rust/runtime/scene-alignment.rs", import.meta.url) },
    { module: "jayess_scene_flex", source: new URL("../rust/runtime/scene-flex.rs", import.meta.url) },
    { module: "jayess_scene_text", source: new URL("../rust/runtime/scene-text.rs", import.meta.url) },
    { module: "jayess_scene_text_font", source: new URL("../rust/runtime/scene-text-font.rs", import.meta.url) },
    { module: "jayess_scene_text_lines", source: new URL("../rust/runtime/scene-text-lines.rs", import.meta.url) },
    { module: "jayess_scene_image", source: new URL("../rust/runtime/scene-image.rs", import.meta.url) },
    { module: "jayess_scene_playback", source: new URL("../rust/runtime/scene-playback.rs", import.meta.url) },
  ],
};

const scene = "skiaScene";
const surface = "rasterSurface";
const native = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_skia_scene::${symbol}`,
  dependencies: [skiaDependency, xmlDependency], parameterTypes, returnType,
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
  ["isScene", { intrinsic: "canvas.isScene", parameterTypes: ["any"], returnType: "boolean" }],
  ["parseScene", withImages("parse_scene", scene)],
  ["drawScene", native("draw_scene", [surface, scene], surface)],
  ["renderScene", withImages("render_scene", surface)],
  ["setAttribute", native("set_attribute", [surface, "string", "string", "string"], "boolean")],
  ["setAttributes", native("set_attributes", [surface, "string", { recordEntries: "string" }], "boolean")],
  ["tickAnimations", native("tick_animations", [surface, "number"], "boolean")],
]);
