# Native windows

`jayess:window` creates desktop windows, receives host input, and presents RGBA
frames. Supply pixels from your own renderer. Window calls belong on the
process's main thread.

```js
import { fromArray } from "jayess:bytes";
import * as window from "jayess:window";

function main() {
  const view = window.create({ title: "Jayess", width: 640, height: 360 });
  const pixel = fromArray([20, 31, 50, 255]);
  window.present(view, pixel, 1, 1);
  window.run(view);
  return 0;
}
```

Use `transpileFile()` to emit the Cargo project and `compileFile()` to build
it. The example scales a one-pixel frame to fill the window.

| Operation | Behavior |
| --- | --- |
| `create({ title, width, height, frame })` | Create a hidden window. Initial dimensions are logical pixels. `frame` defaults to true. |
| `show(view)`, `hide(view)`, `frame(view, enabled)`, `setTitle(view, title)` | Change visibility, decorations, or title. |
| `width(view)`, `height(view)`, `scaleFactor(view)` | Read the current physical dimensions and DPI scale. |
| `setFullscreen(view, enabled)`, `isFullscreen(view)` | Change or query borderless fullscreen on the monitor containing the window. |
| `present(view, pixels, width, height)` | Copy the current pixel data, replace any pending frame, and request a redraw. |
| `requestRender(view, pixels, width, height)` | Read the buffer at the next visible redraw. Multiple requests before a redraw keep the latest frame. |
| `pollEvent(view)`, `waitEvent(view, milliseconds)` | Read one queued event or `null`. `pollEvent` is nonblocking. |
| `pollEvents(view)` | Pump pending native events without waiting and drain the queue in arrival order. |
| `dispatchEvents(view, callback)` | Drain events, keep the latest pointer move and resize per batch, and invoke the callback for each retained event. Without a callback, dispatch to registered listeners. [Window callbacks](window-callbacks.md) |
| `requestClose(view)`, `isClosing(view)`, `shouldClose(view)`, `close(view)` | Request or complete closure. Repeated requests queue one close event. |
| `run(view)` | Show the window, pump events, and release it on close. |
| `openLink(source)`, `executeLink(path)` | Open an HTTP(S) address, local file, or directory in the host's default application, or execute a local file. |

## Frame buffers

Pass a `jayess:bytes` buffer of exactly `width * height * 4` bytes in row-major
RGBA order with no row padding. Frame dimensions must be positive integers.
The presenter composites alpha over black and scales the frame to fill the
client area with nearest-neighbor sampling. For pixel-for-pixel drawing,
render at the physical dimensions reported by the window.

With `requestRender`, edits made before the next redraw appear in the frame.
A hidden window holds the pending frame until shown. Closing releases the
frame. `run` and event polling drive redraws. `presentationStats(view)`
reports the number of presented frames and reused snapshots.

## Events

Every event has a `type` and boolean `ctrlKey`, `shiftKey`, `altKey`,
`metaKey`, and `isComposing` fields. Other fields are nullable.

| Events | Payload |
| --- | --- |
| `mouseMove`, `mouseDown`, `mouseUp` | Physical coordinates `x`, `y`, and the `button` on press and release. |
| `wheel` | Pointer coordinates, `deltaX`, `deltaY`, and a `deltaMode` of `"line"` or `"pixel"`. Positive deltas advance the viewport right or down. |
| `keyDown`, `keyUp` | Normalized logical `key`, such as `"left"` or `"delete"`. |
| `textInput` | Committed Unicode `text` from the host keyboard layout or input method. |
| `resize`, `scaleFactor` | Physical `width` and `height`, or the current `scaleFactor`. |
| `mouseLeave`, `blur`, `close`, `presented` | Pointer exit, focus loss, close intent, or successful frame presentation. |

Event batches can be iterated more than once. Empty batches are falsey.
Dispatch callbacks can call window APIs and must return null. Windows share
an event pump and each has its own event queue. Poll each handle in an
app-owned event loop to handle multiple windows.

Run `node custom-test/window-render-queue/run.js` from the repository root
to verify deferred presentation. [Desktop probes](native-desktop-verification.md)
