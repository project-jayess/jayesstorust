import { rasterBuiltin, skiaDependency } from "./skia.js";
import { gpuCommandBuiltins } from "./gpu-commands.js";

const windowsTarget = "cfg(windows)";
const acceleratedSkia = {
  name: skiaDependency.name,
  alias: skiaDependency.alias,
  location: { ...skiaDependency.location, features: ["d3d"] },
  target: windowsTarget,
  support: [{ module: "jayess_skia_gpu", source: new URL("../rust/runtime/skia-gpu.rs", import.meta.url) }],
};
const direct3d = {
  name: "windows",
  alias: "jayess_windows_d3d",
  location: {
    version: "=0.62.2",
    features: ["Win32_Graphics_Direct3D", "Win32_Graphics_Direct3D12", "Win32_Graphics_Dxgi_Common"],
  },
  target: windowsTarget,
  support: [{ module: "jayess_skia_direct3d", source: new URL("../rust/runtime/skia-direct3d.rs", import.meta.url) }],
};

const surface = "rasterSurface";
const create = (symbol, parameterTypes) => ({
  rustPath: `crate::jayess_skia_gpu::${symbol}`,
  dependencies: [skiaDependency, acceleratedSkia, direct3d],
  parameterTypes,
  returnType: surface,
});

export const gpuBuiltins = new Map([
  ...gpuCommandBuiltins,
  ["createCanvas", {
    ...create("create_automatic", ["number", "number"]),
    overloads: new Map([[3, create("create_with_backend", ["number", "number", "string"])]]),
  }],
  ["backend", rasterBuiltin("backend", [surface], "string")],
]);
