import { nullable, recordType } from "../semantic/value-types.js";
import { skiaDependency } from "./skia.js";
import { windowDependencies } from "./window.js";

const runtime = (name) => ({
  module: `jayess_gpu_${name.replaceAll("-", "_")}`,
  source: new URL(`../rust/runtime/gpu-${name}.rs`, import.meta.url),
});
const wgpu = {
  name: "wgpu", alias: "wgpu",
  location: { version: "=26.0.1", "default-features": false, features: ["std", "wgsl", "noop"] },
  support: ["device", "surface", "frame", "readback"].map(runtime),
};
const windows = {
  ...wgpu,
  target: "cfg(windows)",
  location: { ...wgpu.location, features: ["dx12"] },
  support: runtime("dx12"),
};
const pollster = { name: "pollster", alias: "pollster", location: { version: "=0.4.0" } };
const naga = { name: "naga", alias: "naga", location: { version: "=26.0.0", features: ["wgsl-in"] } };
const dependencies = [skiaDependency, wgpu, windows, pollster];
const number = "number";
const string = "string";
const boolean = "boolean";
const device = "gpuDevice";
const surface = "gpuSurface";
const frame = "gpuFrame";
const buffer = "gpuBuffer";
const texture = "gpuTexture";
const shader = "gpuShader";
const pipeline = "gpuPipeline";
const raster = "rasterSurface";
const field = (name, type, fallback) => ({
  name, type, ...(fallback === undefined ? {} : { default: { kind: typeof fallback, value: fallback } }),
});
const options = (...fields) => ({ projectedFields: fields });
const list = (name, items) => ({
  name, type: { allowNull: true, projectedItems: items }, default: { kind: "null" },
});
const binding = (name, type) => options(
  { name: "slot", type: nullable(number), default: { kind: "null" } }, field(name, type),
);
const fields = (type, ...names) => names.map((name) => field(name, type));
const native = (module, symbol, parameterTypes, returnType = "null") => ({
  rustPath: `crate::jayess_gpu_${module}::${symbol}`,
  dependencies, parameterTypes, returnType,
});
const caps = recordType([
  ["backend", string], ["hardware", boolean], ["draw", boolean],
  ["maxBufferSize", number], ["maxTextureSize", number],
  ["maxVertexBuffers", number], ["maxTextures", number],
]);
const target = recordType([["windowBacked", boolean], ["width", number], ["height", number], ["format", string]]);
const shaderSupport = [runtime("shader")];
const pipelineSupport = [...shaderSupport, runtime("vertex-layout"), runtime("pipeline")];
const vertexAttribute = options(...fields(number, "location", "offset"), field("format", string));
const pipelineOptions = options(
  ...fields(shader, "vertex", "fragment"), field("primitive", string, "triangle-list"),
  list("vertexLayouts", options(field("stride", number), list("attributes", vertexAttribute))),
);
const drawOptions = options(
  field("vertexCount", number), field("instanceCount", number, 1),
  list("vertexBuffers", binding("buffer", buffer)), list("textures", binding("texture", texture)),
);

export const gpuCommandBuiltins = [
  ["createDevice", native("device", "create", [options(field("backend", string, "auto"))], device)],
  ["deviceCapabilities", native("device", "capabilities", [device], caps)],
  ["createSurface", {
    ...native("window_surface", "create", ["nativeWindow"], surface),
    dependencies: [...dependencies, ...windowDependencies],
    runtimeSupport: [runtime("window-surface")],
  }],
  ["createOffscreenSurface", native("surface", "offscreen", [options(...fields(number, "width", "height"))], surface)],
  ["surfaceCapabilities", native("surface", "capabilities", [surface], target)],
  ["beginFrame", native("frame", "begin", [device, surface], frame)],
  ["clear", native("frame", "clear", [frame, options(...fields(number, "red", "green", "blue", "alpha"))])],
  ["endFrame", native("frame", "end", [frame], nullable(raster))],
  ["createBuffer", {
    ...native("buffer", "create", [device, options(field("size", number), field("usage", string))], buffer),
    runtimeSupport: [runtime("buffer")],
  }],
  ["uploadBuffer", {
    ...native("buffer", "upload", [buffer, "bytes"]),
    runtimeSupport: [runtime("buffer")],
  }],
  ["bufferBytes", {
    ...native("buffer", "bytes", [buffer], "bytes"),
    runtimeSupport: [runtime("buffer")],
  }],
  ["createTexture", {
    ...native("texture", "create", [device, options(...fields(number, "width", "height"),
      field("format", string, "rgba8unorm"))], texture),
    runtimeSupport: [runtime("texture")],
  }],
  ["uploadImage", {
    ...native("texture", "upload", [texture, raster]),
    runtimeSupport: [runtime("texture")],
  }],
  ["createShader", {
    ...native("shader", "create", [device, options(...fields(string, "stage", "source"),
      field("entry", string, "main"))], shader),
    dependencies: [...dependencies, naga], runtimeSupport: shaderSupport,
  }],
  ["createPipeline", {
    ...native("pipeline", "create", [device, pipelineOptions], pipeline),
    dependencies: [...dependencies, naga], runtimeSupport: pipelineSupport,
  }],
  ["draw", {
    ...native("draw", "draw", [frame, pipeline, drawOptions]),
    dependencies: [...dependencies, naga],
    runtimeSupport: [...pipelineSupport, runtime("buffer"), runtime("texture"), runtime("draw")],
  }],
];
