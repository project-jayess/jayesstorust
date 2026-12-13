import { nullable, recordType } from "../semantic/value-types.js";
import { webpAnimationBuiltins } from "./webp-animation.js";

export const skiaDependency = {
  name: "skia-safe", alias: "skia_safe", location: { version: "=0.158.0" },
  support: [
    { module: "jayess_skia_raster", source: new URL("../rust/runtime/skia-raster.rs", import.meta.url) },
    { module: "jayess_raster_frames", source: new URL("../rust/runtime/raster-frames.rs", import.meta.url) },
    { module: "jayess_bitmap_font", source: new URL("../rust/runtime/bitmap-font.rs", import.meta.url) },
    { module: "jayess_bitmap_font_metrics", source: new URL("../rust/runtime/bitmap-font-metrics.rs", import.meta.url) },
    { module: "jayess_bitmap_font_draw", source: new URL("../rust/runtime/bitmap-font-draw.rs", import.meta.url) },
    { module: "jayess_bitmap_font_align", source: new URL("../rust/runtime/bitmap-font-align.rs", import.meta.url) },
    { module: "jayess_font_registry", source: new URL("../rust/runtime/font-registry.rs", import.meta.url) },
    { module: "jayess_system_font", source: new URL("../rust/runtime/system-font.rs", import.meta.url) },
    { module: "jayess_vector_font", source: new URL("../rust/runtime/vector-font.rs", import.meta.url) },
    { module: "jayess_font_default_glyphs", source: new URL("../rust/runtime/font-default-glyphs.rs", import.meta.url) },
    { module: "jayess_canvas_drawing", source: new URL("../rust/runtime/canvas-drawing.rs", import.meta.url) },
    { module: "jayess_canvas_text", source: new URL("../rust/runtime/canvas-text.rs", import.meta.url) },
    { module: "jayess_canvas_text_layout", source: new URL("../rust/runtime/canvas-text-layout.rs", import.meta.url) },
    { module: "jayess_canvas_state", source: new URL("../rust/runtime/canvas-state.rs", import.meta.url) },
    { module: "jayess_canvas_paths", source: new URL("../rust/runtime/canvas-paths.rs", import.meta.url) },
    { module: "jayess_canvas_curves", source: new URL("../rust/runtime/canvas-curves.rs", import.meta.url) },
    { module: "jayess_skia_image_pixels", source: new URL("../rust/runtime/skia-image-pixels.rs", import.meta.url) },
    { module: "jayess_skia_image_transform", source: new URL("../rust/runtime/skia-image-transform.rs", import.meta.url) },
    { module: "jayess_skia_image_transfer", source: new URL("../rust/runtime/skia-image-transfer.rs", import.meta.url) },
    { module: "jayess_skia_image_data", source: new URL("../rust/runtime/skia-image-data.rs", import.meta.url) },
    { module: "jayess_skia_image_netpbm", source: new URL("../rust/runtime/skia-image-netpbm.rs", import.meta.url) },
    { module: "jayess_skia_image_bmp", source: new URL("../rust/runtime/skia-image-bmp.rs", import.meta.url) },
    { module: "jayess_skia_image_tga", source: new URL("../rust/runtime/skia-image-tga.rs", import.meta.url) },
  ],
};
export const codecDependency = {
  name: "image-webp", alias: "jayess_image_webp", location: { version: "=0.2.5" },
  support: [
    { module: "jayess_skia_image_webp", source: new URL("../rust/runtime/skia-image-webp.rs", import.meta.url) },
    { module: "jayess_skia_image_codec", source: new URL("../rust/runtime/skia-image-codec.rs", import.meta.url) },
    { module: "jayess_skia_webp_animation_read", source: new URL("../rust/runtime/skia-webp-animation-read.rs", import.meta.url) },
    { module: "jayess_skia_webp_animation_write", source: new URL("../rust/runtime/skia-webp-animation-write.rs", import.meta.url) },
  ],
};
export const sceneImageSupport = [
  { module: "jayess_scene_image_file", source: new URL("../rust/runtime/scene-image-file.rs", import.meta.url) },
  { module: "jayess_scene_animation", source: new URL("../rust/runtime/scene-animation.rs", import.meta.url) },
];
const surface = "rasterSurface";
const number = "number";
const color = { projectedFields: ["red", "green", "blue", "alpha"].map((name) => ({ name, type: number })) };

export const rasterBuiltin = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_skia_raster::${symbol}`, dependency: skiaDependency, parameterTypes, returnType,
});
const native = rasterBuiltin;
const pixel = (symbol, parameterTypes, returnType) => ({
  rustPath: `crate::jayess_skia_image_pixels::${symbol}`, dependency: skiaDependency, parameterTypes, returnType,
});
const transform = (symbol, parameterTypes) => ({
  rustPath: `crate::jayess_skia_image_transform::${symbol}`, dependency: skiaDependency, parameterTypes, returnType: surface,
});
const transfer = (symbol, parameterTypes) => ({
  rustPath: `crate::jayess_skia_image_transfer::${symbol}`, dependency: skiaDependency, parameterTypes, returnType: surface,
});
const codec = (symbol, parameterTypes, returnType = surface) => ({
  rustPath: `crate::jayess_skia_image_codec::${symbol}`, dependencies: [skiaDependency, codecDependency], parameterTypes, returnType,
});
const webp = (symbol, parameterTypes, returnType = surface) => ({
  rustPath: `crate::jayess_skia_image_webp::${symbol}`, dependencies: [skiaDependency, codecDependency], parameterTypes, returnType,
});
const netpbm = (symbol, parameterTypes, returnType = surface) => ({
  rustPath: `crate::jayess_skia_image_netpbm::${symbol}`, dependency: skiaDependency, parameterTypes, returnType,
});

const width = native("width", [surface], number);
const height = native("height", [surface], number);
const clear = native("clear", [surface, color], surface);
const rect = native("fill_rect", [surface, number, number, number, number, color], surface);
const savePng = native("save_png", [surface, "string"], "boolean");

export const imageBuiltins = new Map([
  ...webpAnimationBuiltins([skiaDependency, codecDependency]),
  ["isAnimation", { intrinsic: "image.isAnimation", parameterTypes: ["any"], returnType: "boolean" }],
  ["loadAnimation", {
    rustPath: "crate::jayess_scene_animation::load_animation",
    dependencies: [skiaDependency, codecDependency], runtimeSupport: sceneImageSupport,
    parameterTypes: ["string"], returnType: "skiaAnimation",
  }],
  ["create", native("create_image", [number, number, color], surface)],
  ["width", width], ["height", height], ["fill", clear], ["savePng", savePng],
  ["metadata", pixel("metadata", [surface], recordType([["width", number], ["height", number]]))],
  ["getPixel", pixel("get_pixel", [surface, number, number],
    nullable(recordType(color.projectedFields.map(({ name, type }) => [name, type]))))],
  ["setPixel", pixel("set_pixel", [surface, number, number, color], surface)],
  ["copy", pixel("copy_image", [surface], surface)],
  ["fillRect", native("replace_rect", [surface, number, number, number, number, color], surface)],
  ["fillRectAlpha", rect],
  ["crop", transform("crop", [surface, number, number, number, number])],
  ["subimage", transform("crop", [surface, number, number, number, number])],
  ["resizeNearest", transform("resize_nearest", [surface, number, number])],
  ["flipHorizontal", transform("flip_horizontal", [surface])],
  ["flipVertical", transform("flip_vertical", [surface])],
  ["rotate90", transform("rotate_90", [surface])],
  ["blit", transfer("blit", [surface, surface, number, number])],
  ["transparentBlit", transfer("transparent_blit", [surface, surface, number, number])],
  ["copyRect", transfer("copy_rect", [surface, number, number, number, number, number, number])],
  ...["Image", "Png", "Jpeg", "Gif", "Bmp"].flatMap((format) => [
    [`decode${format}`, codec(`decode_${format.toLowerCase()}`, ["bytes"])],
    [`load${format}`, codec(`load_${format.toLowerCase()}`, ["string"])],
  ]),
  ["loadJpg", codec("load_jpeg", ["string"])],
  ["packImage", { ...codec("pack_image", ["string"]), assetArgument: { index: 0, kind: "image" } }],
  ["saveBmp", {
    rustPath: "crate::jayess_skia_image_bmp::save_bmp", dependency: skiaDependency,
    parameterTypes: [surface, "string"], returnType: "boolean",
  }],
  ["saveTga", {
    rustPath: "crate::jayess_skia_image_tga::save_tga", dependency: skiaDependency,
    parameterTypes: [surface, "string"], returnType: "boolean",
  }],
  ["loadTga", {
    rustPath: "crate::jayess_skia_image_tga::load_tga", dependency: skiaDependency,
    parameterTypes: ["string"], returnType: surface,
  }],
  ["encodePng", codec("encode_png", [surface], "bytes")],
  ["decodeWebp", webp("decode_webp", ["bytes"])],
  ["loadWebp", webp("load_webp", ["string"])],
  ["encodeWebp", webp("encode_webp", [surface], "bytes")],
  ["saveWebp", webp("save_webp", [surface, "string"], "boolean")],
  ...["Ppm", "Pgm"].flatMap((format) => [
    [`decode${format}`, netpbm(`decode_${format.toLowerCase()}`, ["bytes"])],
    [`encode${format}`, netpbm(`encode_${format.toLowerCase()}`, [surface], "bytes")],
    [`load${format}`, netpbm(`load_${format.toLowerCase()}`, ["string"])],
    [`save${format}`, netpbm(`save_${format.toLowerCase()}`, [surface, "string"], "boolean")],
  ]),
  ["metadataFromFile", codec("metadata_from_file", ["string"], recordType([
    ["width", number], ["height", number], ["format", "string"],
  ]))],
]);

