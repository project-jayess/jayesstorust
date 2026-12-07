# Async functions and await

Calling an `async function` declaration or an [async expression](async-expressions.md) returns a typed task. Arguments and parameter defaults are evaluated when the function is called. The function body starts when the task is consumed with `await` in an async body or `waitSync(task)` from `jayess:async` in synchronous code.

`await` evaluates its operand once and consumes the task. It returns the task's typed result or propagates the exception at the await site. Native subprocess tasks started by `jayess:subprocess.run` can make progress before they are awaited. [Filesystem tasks](async-filesystem.md) and [stream tasks](async-streams.md) run when consumed.

Use the [async composition helpers](async-composition.md) to construct ready tasks or attach recovery and cleanup.
Use [`all` or `allSettled`](async-batch.md) to collect task results in input order.
Use [async sleep and delay](async-timing.md) for tasks with a timer deadline.
Use [cancellation waits](async-cancellation.md) to await a token or sleep with cancellation.

Ordinary async calls run their bodies on the consuming thread. Use [`spawn`](async-spawn.md) to start a task-returning function on a native worker. Waiting on a pending native task blocks the consuming thread. A shared scheduler, async generators, and top-level await remain planned. Keep `main` synchronous and use `waitSync` to collect a task from it.

Run `node custom-test/async-await/run.js` to verify deferred body execution, nested awaits, a native subprocess, and exception propagation.
