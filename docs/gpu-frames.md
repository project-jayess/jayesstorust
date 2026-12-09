# GPU devices and frames

`jayess:gpu` opens a device with `createDevice({ backend })`. The default `"auto"` selects Direct3D 12 hardware on Windows when available and falls back to software. Set `JAYESS_DISABLE_GPU=1` to exercise the fallback. The explicit `"direct3d12"` option reports a diagnostic when the hardware is unavailable.

`"software"` supports clear and window presentation. `"validation"` uses the wgpu no-op backend to check resources, shader pipelines, and command sequences on an offscreen surface. [wgpu 26.0.1](https://docs.rs/wgpu/26.0.1/wgpu/)

`deviceCapabilities(device)` reports the backend, hardware flag, draw capability, and buffer, texture, and slot limits. `createSurface(view)` wraps an existing Jayess window. `createOffscreenSurface({ width, height })` creates a headless frame target. `surfaceCapabilities(surface)` reports its width, height, `rgba8unorm` format, and whether it uses a window.

```js
import * as gpu from "jayess:gpu";
import * as window from "jayess:window";

function main() {
  const view = window.create({ title: "GPU clear", width: 320, height: 180 });
  const device = gpu.createDevice({ backend: "auto" });
  const target = gpu.createSurface(view);
  const frame = gpu.beginFrame(device, target);
  gpu.clear(frame, { red: 20, green: 31, blue: 42, alpha: 1 });
  gpu.endFrame(frame);
  window.run(view);
  return 0;
}
```

A surface admits one open frame. `clear` and `draw` use that frame until `endFrame` submits it. Window-backed Direct3D frames read the result into the existing window presenter. `endFrame` returns the raster snapshot for those frames and for software frames. Headless Direct3D and validation frames return `null`.

Run `node custom-test/gpu-commands/run.js` for the headless validation probe. Run `node custom-test/gpu-commands/desktop.js` on a desktop to verify rendered pixels and native presentation through the managed Sokol facade.

See [GPU resources and draws](gpu-resources.md) for buffer, texture, shader, and pipeline descriptors.
