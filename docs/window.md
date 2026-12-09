# Native windows

`jayess:window` creates desktop windows through Winit and presents Skia canvas snapshots through Softbuffer. Use `transpileFile()` to emit the Cargo project, or `compileFile()` to build it. Window calls belong on the process's main thread.

```js
import * as canvas from "jayess:canvas";
import * as window from "jayess:window";

function main() {
  const view = window.create({ title: "Jayess", width: 640, height: 360 });
  const surface = canvas.create(640, 360);
  canvas.clear(surface, { red: 20, green: 31, blue: 50, alpha: 1 });
  window.present(view, surface);
  window.run(view);
  return 0;
}
```

| Operation | Behavior |
| --- | --- |
| `create({ title, width, height, frame })` | Create a hidden window. Initial dimensions are logical pixels. `frame` defaults to true. |
| `show(view)`, `hide(view)`, `frame(view, enabled)`, `setTitle(view, title)` | Change visibility, decorations, or title |
| `width(view)`, `height(view)`, `scaleFactor(view)` | Read the current physical dimensions and DPI scale |
| `present(view, surface)` | Snapshot a canvas and request a redraw. Resize redraws scale that snapshot to fit. |
| `requestRender(view, surface)` | Schedule the canvas for the next visible native redraw. Multiple pending requests collapse to the latest canvas. |
| `pollEvent(view)`, `waitEvent(view, milliseconds)` | Read one queued event or `null`. `pollEvent` is nonblocking. |
| `pollEvents(view)` | Pump pending native events without waiting and drain the queue into an iterable snapshot in arrival order. |
| `dispatchEvents(view, callback)` | Drain queued events, keep the latest mouse move and resize per batch, invoke the callback for each retained event, and return the dispatched batch. |
| `requestClose(view)`, `isClosing(view)`, `shouldClose(view)`, `close(view)` | Signal, check, or complete closure. Repeated requests queue one close event. |
| `run(view)` | Show the window, pump native events, and release the native window on close |

Every event has a `type` and boolean `ctrlKey`, `shiftKey`, `altKey`, `metaKey`, and `isComposing` fields. Other fields are nullable.

| Events | Payload |
| --- | --- |
| `mouseMove`, `mouseDown`, `mouseUp` | Physical pixel coordinates in `x` and `y`, with `button` on press and release |
| `wheel` | Pointer coordinates, `deltaX`, `deltaY`, and `deltaMode` of `"line"` or `"pixel"`. Positive deltas advance the viewport right or down. |
| `keyDown`, `keyUp` | Normalized logical `key`, such as `"left"` or `"delete"` |
| `textInput` | Committed `text` from the host keyboard layout or input method |
| `resize`, `scaleFactor` | Physical `width` and `height`, or the current `scaleFactor` |
| `mouseLeave`, `blur`, `close`, `presented` | Pointer exit, focus loss, close intent, and successful canvas presentation |

Text input uses the host's committed Unicode text. A dead key or IME preedit can wait for more input before producing a commit. Display initialization and presentation errors produce a runtime diagnostic.

An event batch can be saved, passed to a function, and iterated with `for...of` more than once. Empty batches are falsey. Batch containers currently expose iteration and truthiness. Events use the same record shape as single-event polling.

`requestRender` takes the canvas snapshot when the native redraw runs, so edits made before that redraw appear in the frame. `present` takes the snapshot at the call and replaces any pending request. A hidden window holds the pending canvas until it becomes visible. Closing the window releases it. Drive redraws with `run`, event polling, or `waitEvent`.

Run `node custom-test/window-render-queue/run.js` to build the deferred rendering probe.

An inline dispatch callback receives one event record and returns `null` by falling through or using a bare return. It can call window APIs. Dispatch preserves the relative order of retained events and holds no window borrow while callbacks run.

```js
window.dispatchEvents(view, (event) => {
  if (event.type === "close") { window.hide(view); }
});
```

Run `node custom-test/skia-window-module/run.js` to build the interactive executable and a first-frame smoke test. Run `node custom-test/window-event-batch/run.js` to verify queue draining. See [window callbacks](window-callbacks.md) for persistent listeners and scheduled frame callbacks.
