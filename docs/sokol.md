# Managed Sokol bindings

`jayess:sokol` exposes window lifecycle and canvas presentation under
the managed Sokol names. It uses the same Winit window handles and
Skia surfaces as `jayess:window`, `jayess:canvas`, and `jayess:gpu`.
Handles can pass between these modules. [Native windows](window.md) ·
[GPU-backed canvases](skia-gpu-canvas.md)

```js
import { clear, create } from "jayess:canvas";
import { createWindow, presentCanvas, runWindow } from "jayess:sokol";

function main() {
  const view = createWindow({ title: "Jayess", width: 640, height: 360 });
  const surface = create(640, 360);
  clear(surface, { red: 20, green: 24, blue: 32, alpha: 1 });
  presentCanvas(view, surface);
  runWindow(view);
  return 0;
}
```

| Operations | Behavior |
| --- | --- |
| `createWindow`, `showWindow`, `hideWindow`, `closeWindow`, `runWindow` | Open, show, hide, and close native windows |
| `windowShouldClose`, `requestWindowClose`, `pollWindowEvents` | Request closure and read the native event queue |
| `addWindowEventListener`, `removeWindowEventListener` | Register and remove window callbacks |
| `windowWidth`, `windowHeight`, `setWindowTitle` | Inspect physical size and set the title |
| `presentCanvas`, `requestCanvasRender` | Present a snapshot or queue a canvas for the next redraw |
| `createCanvas`, `backend` | Select and inspect an off-screen Skia backend |
| `createDevice`, `createSurface`, `deviceCapabilities`, `surfaceCapabilities` | Open a GPU device and inspect the device and render target |
| `beginFrame`, `clear`, `draw`, `endFrame` | Submit GPU commands and present the resulting frame |
| `createBuffer`, `uploadBuffer`, `createTexture`, `uploadImage`, `createShader`, `createPipeline` | Manage device-owned resources and pipelines |

Use `transpileFile()` to emit the Cargo project or `compileFile()` to
build it. Window calls retain the window presenter. Calls to
`createCanvas` retain the GPU backend selection code.
The resource and frame calls use the [GPU device API](gpu-frames.md). Use [`jayess:sokol/raw`](sokol-raw.md) for the separately linked graphics SDK.

Run `node custom-test/sokol-managed/run.js` to check both compiler modes
and run the off-screen probe. It prints `42`. Set
`JAYESS_SOKOL_WINDOW=1` on a desktop session to include a window
lifecycle check in the same executable.
