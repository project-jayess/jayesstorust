# Window listeners and frame callbacks

Register a persistent listener with `addEventListener(view, name, (event, activeView) => { ... })`. It returns the registered callable. Keep it for `removeEventListener(view, name, callback)`, which removes matching registrations by callable identity and returns their count.

`dispatchEvents(view)` pumps the window and dispatches the queued, coalesced event batch to matching listeners in registration order. It returns that batch. Changes to listener registrations apply to later batches. `dispatchEvents(view, callback)` continues to support one-off batch handling. Polling APIs can read the queue directly.

`requestFrame(view, (activeView) => { ... })` schedules a one-shot callback and returns its numeric handle. A closed window returns zero. Use `cancelFrame(view, handle)` to cancel pending work on its owning window. Cancellation succeeds until the callback begins, including when an earlier callback in the same pass cancels it.

`runFrame(view)` pumps events and executes one pass of registered listeners and pending frame callbacks. `dispatchEvents(view)` also runs one explicit pass. Callbacks added during a pass run on a later pass. Use `requestRender(activeView, pixels, width, height)` to queue an RGBA frame. [Frame buffers](window.md#frame-buffers)

`run(view)` drives pending frame callbacks at the target configured by `setFps(view, fps)`. The default is 60, and `currentFps(view)` reads the current target. `measuredFps(view)` estimates frame presentations per second from the last second of successful native presents. It returns zero until the sample has enough timestamps. The event pump can dispatch input between scheduled frame passes.

`run(view)` also dispatches due [timer callbacks](timer-callbacks.md) on the window thread when the program uses `jayess:timers`.

Stored callbacks must return null and use cycle-safe captures. Use the supplied window argument to act on the window. The dispatcher releases its window borrow before invoking callbacks, and a recursive registered dispatch on the same window returns an empty batch.

Run `node custom-test/window-listeners/run.js` on a desktop to verify removal, deferred frame scheduling, and close dispatch. The probe prints `42` and copies its executable to `custom-test/window-listeners/dist`.

Run `node custom-test/window-frame-control/run.js` to verify cancellation, manual frame passes, and presentation measurements.
