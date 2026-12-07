# Filesystem tasks

Each supported synchronous `jayess:fs` function has a task-returning counterpart with the `Sync` suffix removed. For example, use `await readText(path)`, `await writeText(path, text)`, or `await walk(path, {})` inside an async function. Synchronous functions can consume tasks with `waitSync` from `jayess:async`.

Arguments evaluate when the task is created. The filesystem operation runs on the consuming thread when the task is awaited. A captured mutable byte handle is read when the operation runs. Result shapes, path rules, and option validation match the synchronous operations. Runtime errors propagate at the await or wait site.

Run `node custom-test/async-filesystem/run.js` to verify deferred writes, directory traversal, recursive copy and removal, and catchable errors. The probe runs in a fresh directory under `temp` and saves the native executable in its `dist` directory.

Use [`jayess:fs/background`](background-filesystem.md) to start the operation on a native worker before consuming its task.
