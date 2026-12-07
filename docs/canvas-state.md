# Canvas transforms and clipping

Use `saveState(canvas)` before changing drawing state and `restoreState(canvas)` to recover the last saved transform and clip. Saves can nest. Restoring with an empty stack leaves the current state as it is. These operations return the same handle, so aliases share the state.

- `translate(canvas, x, y)` and `scale(canvas, x, y)` compose with the current transform.
- `clipRect(canvas, x, y, width, height)` intersects the active clip with the rectangle under the current transform. The clip stays fixed in surface coordinates after later transforms.
- Canvas drawing operations use the active state. `clear` clears within the clip. Pixel reads, canvas copies, image-module operations, and XML scene rendering use surface coordinates independently of immediate drawing state.

Run `node custom-test/canvas-state/run.js` to check nested state restoration, clip intersection, and coordinate isolation. The probe prints `42` and saves its executable under `custom-test/canvas-state/dist`.

## Clip stack

`pushClip(canvas, x, y, width, height)` saves the active clip and intersects it with the transformed rectangle. `popClip(canvas)` restores the previous clip and throws a catchable string if the stack is empty. These operations preserve the current transform. `saveState` and `restoreState` also save and restore the clip stack.

`currentClip(canvas)` returns a snapshot with `x`, `y`, `width`, and `height` in surface coordinates. The result is bounded by the surface and has zero width and height when the clip is empty.

Run `node custom-test/canvas-clip-stack/run.js` to check nested clipping, rendered pixels, and recovery from an empty stack. The probe prints `42` and saves its executable under `custom-test/canvas-clip-stack/dist`.
