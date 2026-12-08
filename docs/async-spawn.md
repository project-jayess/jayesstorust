# Native async workers

`spawn(worker, args)` from `jayess:async` starts a named task-returning Jayess function on a native thread. It returns a typed task immediately. Use `await` or `waitSync` to collect the result or catch an exception raised on the worker.

Pass a fixed array of transferable arguments. Workers use the same [transfer rules](native-threads.md) as `jayess:thread`. Data is copied across the thread boundary, while channels and cancellation tokens can share their native state. The worker and its callees must avoid module state and native dependencies. Function defaults and the async body run on the worker.

The transfer rules also apply to [typed task rejections](async-worker-rejections.md).

Each explicit spawn starts one worker thread. Waiting collects the result
and dispatches due callbacks on the consuming thread. [Worker waits and timers](async-worker-timers.md)

Run `node custom-test/async-spawn/run.js` to verify both compiler modes and build the native probe. The probe waits for two workers to report readiness before releasing either one, then prints `42`. The executable is saved in `custom-test/async-spawn/dist/`.
