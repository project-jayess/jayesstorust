# Background filesystem tasks

`jayess:fs/background` exports the same task-returning operation names as [`jayess:fs`](async-filesystem.md), including `readText`, `writeBytes`, and `walk`. Each call starts one native worker immediately. `await` or `waitSync` collects its result and [dispatches due callbacks](async-worker-timers.md) while waiting. Filesystem errors propagate as Jayess exceptions when the task is consumed.

Arguments are evaluated at the call site. Mutable bytes are copied before the worker starts, so later writes through the original handle cannot change the pending operation. Independent tasks can finish in any order. Wait for one operation before starting another that depends on it.

The background API also includes [temporary file and directory creation](filesystem-temp.md).

Run `node custom-test/background-filesystem/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/background-filesystem/dist/`. Launch the executable from a writable working directory.
