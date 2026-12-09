# Timer callbacks

Import `setTimeout(callback, milliseconds, args?)` or `setInterval(callback, milliseconds, args?)` from `jayess:timers`. Pass a fixed array to supply typed positional arguments, or omit it for a zero-argument callback. The compiler infers callback parameter types from the array. Scheduling copies the argument slots, retaining the identity of any shared values in those slots. Replacing a slot in the source array after scheduling leaves the scheduled argument intact.

Callbacks return a scalar or null, directly or through an async task, and captures must be cycle-safe. Timeouts accept a finite nonnegative duration. Intervals require a positive duration.

Timers run on the calling thread when you call `runNext()`, await the timer's `done` task, or pass that task to `waitSync`. `runNext` resumes an active callback or starts the earliest scheduled timer and waits for that firing to finish. It returns false when both queues are empty. Waiting for a timer can run earlier callbacks first.

Awaiting `sleep(milliseconds)` also dispatches callbacks with deadlines at or before the sleep task's deadline. Timers scheduled for later remain queued. During `window.run(view)`, the window loop wakes for timer deadlines and dispatches due callbacks on the same thread.

Waiting for a [native async worker, background filesystem task, or spawned pipeline](async-worker-timers.md) also dispatches due callbacks on the consuming thread.

Use `clearTimeout(handle)` or `clearInterval(handle)` to cancel pending work. The `done` task returns the callback result, the last completed interval result, or null if no callback completed. An interval schedules its next tick after the current callback finishes. A thrown value stops that timer. A synchronous firing propagates string errors to the caller driving the queue. Non-string failures reject the timer's `done` task. [Typed timer failures](timer-typed-failures.md)

Waiting for [`done` in a concurrent batch](timer-local-wait.md) lets peers
run before the deadline and allows them to clear the timer.

When the local scheduler starts an async callback, its awaits let peer tasks run. Its result or string rejection settles its `done` task. [Async timer callbacks](async-timer-cooperation.md)

Run `node custom-test/timer-callbacks/run.js` to verify deadline ordering, cancellation, callback results, and errors. The probe prints `42` and saves its executable under `custom-test/timer-callbacks/dist`.

Run `node custom-test/timer-arguments/run.js` to verify inferred arguments for named callbacks and closures, argument snapshots, and repeated interval ticks.

Run `node custom-test/timer-sleep-dispatch/run.js` to check deadline-limited dispatch during sleep. On a desktop, run `node custom-test/window-timer-dispatch/run.js` to verify that a scheduled timeout can close a running window.

Run `node custom-test/timer-async-callback/run.js` to verify that a scheduled async callback can await a sleep, let another timer run, and return a value or propagate an error.
