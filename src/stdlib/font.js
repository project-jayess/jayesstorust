import { nullable, recordType } from "../semantic/value-types.js";
import { skiaDependency } from "./skia.js";

const font = "fontHandle";
const optionalFont = nullable(font);
const surface = "rasterSurface";
const fields = ["charWidth", "charHeight", "advance", "baseline", "lineHeight"];
const projected = (fields) => ({ projectedFields: fields.map((name) => ({ name, type: "number" })) });
const record = (...names) => recordType(names.map((name) => [name, "number"]));
const operation = (symbol, parameterTypes, returnType, module = "jayess_bitmap_font") => ({
  rustPath: `crate::${module}::${symbol}`, dependency: skiaDependency, parameterTypes, returnType,
});
const registry = (symbol, parameters, result) => operation(symbol, parameters, result, "jayess_font_registry");
const metrics = (symbol, parameters, result) => operation(symbol, parameters, result, "jayess_bitmap_font_metrics");
const glyphMetrics = recordType([...record("width", "height", "advance").fields, ["missing", "boolean"]]);
const color = projected(["red", "green", "blue", "alpha"]);
const alignedArgs = [surface, optionalFont, "string", projected(["x", "y", "width", "height"]), color];
const alignment = { projectedFields: [["align", "left"], ["verticalAlign", "top"]].map(([name, value]) => ({
  name, type: "string", default: { kind: "string", value },
})) };
const aligned = (symbol, parameters) => operation(symbol, parameters, surface, "jayess_bitmap_font_align");
const fileFont = (symbol, parameters) => ({
  ...operation(symbol, parameters, font, "jayess_bitmap_font_file"),
  requiresJsonRuntime: true,
  runtimeSupport: ["bitmap", "vector"].map((kind) => ({
    module: `jayess_${kind}_font_file`,
    source: new URL(`../rust/runtime/${kind}-font-file.rs`, import.meta.url),
  })),
});
const fontSize = { name: "size", type: "number", default: { kind: "number", value: 16 } };
const systemOptions = { allowNull: true, projectedFields: [
  { name: "disabled", type: "boolean", default: { kind: "boolean", value: false } },
  fontSize,
  { name: "family", type: "string", default: { kind: "string", value: "" } },
] };
const system = (symbol, parameters, result = font) => operation(symbol, parameters, result, "jayess_system_font");

export const fontBuiltins = new Map([
  ["createFont", operation("create", ["string", { recordEntries: { projectedItems: "string" } }, projected(fields)], font)],
  ["loadFont", { ...fileFont("load", ["string", "string"]),
    overloads: new Map([[3, fileFont("load_with_options", ["string", "string", {
      projectedFields: [fontSize],
    }])]]) }],
  ["packFont", {
    ...fileFont("packed", ["string", { projectedFields: [{ name: "name", type: "string" }, fontSize] }]),
    assetArgument: { index: 0, kind: "font" },
  }],
  ["defaultFont", registry("default_font", [], font)],
  ["registerFont", registry("register", [font], "null")],
  ["getFont", registry("get", ["string"], font)],
  ["setDefaultFont", registry("set_default", ["string"], "null")],
  ["systemDefaultFont", { ...system("system_default", []),
    overloads: new Map([[1, system("system_with_options", [systemOptions])]]) }],
  ["registerSystemDefaultFont", { ...system("register_default", ["string"]),
    overloads: new Map([[2, system("register_with_options", ["string", systemOptions])]]) }],
  ["isVectorFont", system("is_vector", [font], "boolean")],
  ["fontMetrics", metrics("metrics", [optionalFont], record(...fields))],
  ["lineHeight", metrics("line_height", [optionalFont], "number")],
  ["measureText", metrics("measure", [optionalFont, "string"], record("width", "height"))],
  ["measureGlyph", metrics("measure_glyph", [optionalFont, "string"], glyphMetrics)],
  ["charWidth", metrics("char_width", [optionalFont, "string"], "number")],
  ["drawText", operation("draw", [surface, optionalFont, "string", "number", "number", color], surface, "jayess_bitmap_font_draw")],
  ["drawTextAligned", { ...aligned("draw_default", alignedArgs),
    overloads: new Map([[6, aligned("draw", [...alignedArgs, alignment])]]) }],
]);
