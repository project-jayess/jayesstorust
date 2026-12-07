# Window listeners and frame callbacks

Register a persistent listener with `addEventListener(view, name, (event, activeView) => { ... })`. It returns the registered callable. Keep it for `removeEventListener(view, name, callback)`, which removes matching registrations by callable identity and returns their count.

`dispatchEvents(view)` pumps the window and dispatches the queued, coalesced event batch to matching listeners in registration order. It returns that batch. Changes to listener registrations apply to later batches. `dispatchEvents(view, callback)` continues to support one-off batch handling. Polling APIs can read the queue directly.

`requestFrame(view, (activeView) => { ... })` schedules a one-shot callback for the next registered dispatch. Call `requestRender(activeView, canvas)` in the callback to queue a Skia frame for presentation. Callbacks scheduled during dispatch run on a later pass. `run(view)` drives registered listeners and frame callbacks until the window closes. Closing a window stops frame callbacks.

`run(view)` also dispatches due [timer callbacks](timer-callbacks.md) on the window thread when the program uses `jayess:timers`.

Stored callbacks must return null and use cycle-safe captures. Use the supplied window argument to act on the window. The dispatcher releases its window borrow before invoking callbacks, and a recursive registered dispatch on the same window returns an empty batch.

Run `node custom-test/window-listeners/run.js` on a desktop to verify removal, deferred frame scheduling, and close dispatch. The probe prints `42` and copies its executable to `custom-test/window-listeners/dist`.
