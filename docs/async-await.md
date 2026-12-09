# Async functions and await

Calling an `async function` declaration or an [async expression](async-expressions.md) returns a typed task. Arguments and parameter defaults are evaluated when the function is called. The function body starts when the task is consumed with `await` in an async body or `waitSync(task)` from `jayess:async` in synchronous code.

`await` evaluates its operand once and consumes the task. It returns the task's typed result or propagates the exception at the await site. Native subprocess tasks started by `jayess:subprocess.run` can make progress before they are awaited. [Filesystem tasks](async-filesystem.md) and [stream tasks](async-streams.md) run when consumed.

Use the [async composition helpers](async-composition.md) to construct ready tasks or attach recovery and cleanup.
Use [typed rejections](typed-task-rejections.md) to carry non-string values to a local catch or recovery callback.
An [escaping typed throw](async-worker-rejections.md) becomes a rejection of the async body’s task.
Use [`all` or `allSettled`](async-batch.md) to collect task results in input order.
Use [`race`](async-race.md) to collect the first outcome from [local async tasks](async-local-selection.md) and [ready, timed, or native worker tasks](async-scheduled-tasks.md).
Use [`any`](async-any.md) to collect the first successful outcome from those tasks.
Use [task controls](async-worker-controls.md) to add deadlines or cancellation to those tasks.
Use [async sleep and delay](async-timing.md) for tasks with a timer deadline.
Use [cancellation waits](async-cancellation.md) to await a token or sleep with cancellation.
Use [generator completion](generator-deferred-completion.md) to pass a deferred task with safe captures across yielding cleanup.

Ordinary async calls run their bodies on the consuming thread and suspend at pending awaits. Use `allSettledConcurrent` to advance several local bodies together. [Concurrent local tasks](async-local-scheduler.md)

Use [`spawn`](async-spawn.md) to start a task-returning function on a native worker. Waits for spawned workers, background filesystem tasks, and spawned pipelines [dispatch due timers](async-worker-timers.md). Keep `main` synchronous and use `waitSync` to collect a task from it.

Run `node custom-test/async-await/run.js` to verify deferred body execution, nested awaits, a native subprocess, and exception propagation.
