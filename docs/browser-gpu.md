# Native GPU rendering with browser UI

The window returned by `jayess:webgui` or `jayess:cef` can host a native GPU
renderer beside an HTML panel. The renderer owns presentation for the
window. The browser handles HTML, CSS, and JavaScript in a right-hand panel
and keeps its usual request bridge.

```js
import { loadDir } from "jayess:webgui";
import { draw, release } from "rust:engine";

function main() {
  const ui = loadDir("./site", { title: "Game", width: 1000, height: 600 });
  const attached = ui.attachRenderer(260, (host, frame) => {
    if (frame.closing) {
      release(host);
      return false;
    }
    return draw(host, frame.viewportWidth, frame.deltaSeconds);
  });
  return attached ? 0 : 1;
}
```

Use the same API with `loadDir` from `jayess:cef`. The engine's Rust crate
chooses its GPU API. Declare callable functions under `jayess.rustCrates` in
the app's `package.json`.

```json
{
  "jayess": {
    "rustCrates": {
      "engine": {
        "path": "native",
        "signatures": {
          "draw": { "parameters": ["Arc<winit::window::Window>", "u32", "f64"], "result": "bool" },
          "release": { "parameters": ["Arc<winit::window::Window>"], "result": "()" }
        }
      }
    }
  }
}
```

The Rust functions receive an owned `Arc<winit::window::Window>`. Use the
compiler's `winit` version, `0.30.13`, in the renderer crate. The window
can back a `wgpu::Surface` or provide native handles for another graphics API.
Create GPU resources once per window and reconfigure the surface when the
physical dimensions change. [Rust renderer example](../custom-test/browser-gpu/native/src/lib.rs)

## Frames and input

Pass a positive integer panel width in logical pixels. The host accounts for DPI and leaves
space for the viewport on resize. The frame callback runs on the native
window thread at the target set by `jayess:window.setFps()`, which defaults
to 60. Return `true` after presenting a frame.

| Frame field | Value |
| --- | --- |
| `width`, `height` | Full client dimensions in physical pixels. |
| `viewportWidth` | Width of the native viewport at `(0, 0)`. Its height is `height`. |
| `scaleFactor` | Current monitor DPI scale. |
| `deltaSeconds` | Time since the previous render callback. The first frame receives `0`. |
| `closing` | Signals the final callback when detaching or closing. Release the engine's surface and window references here. |

Use `ui.detachRenderer()` to release the renderer and return the browser to
full-window layout. Attach again to use a different renderer. Attachment
returns `false` when a renderer is already attached or the window is closing. Use
the callback's `host` argument with `jayess:window` for native input, frame
pacing, or requesting closure. The HTML panel uses `window.jayess.request()`
for game commands and state. GPU frames go directly to the native window.
[Window events](window-callbacks.md) · [Browser requests](webgui-requests.md)

## Run the demo

```powershell
node custom-test/browser-gpu/run.js
node custom-test/browser-gpu/run.js --cef
```

Resize the window, pause the rotating triangle, and switch its palette using
the HTML buttons. Add `--verify` to check native presentation, the docked
panel's size, browser requests, and clean shutdown. The runner saves the
executables and any required CEF files in `custom-test/browser-gpu/dist/`.
