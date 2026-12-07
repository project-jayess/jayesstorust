# Subprocess tasks

`run(executable, args, options?)` from `jayess:subprocess` starts a native child and returns a typed task while the child runs. It takes the same options as `runSync`, including timeouts and cancellation. Launch failures throw when `run` is called.

`waitSync(task)` from `jayess:async` waits for the task and returns the ordinary subprocess completion record. It consumes the result once across all aliases. Child output is decoded when the result is collected. Dropping the last uncollected task requests child termination using the existing subprocess handle behavior.

Use [`await` in an async function](async-await.md) to collect the same result. Use [stream tasks](async-streams.md) for incremental reads or [stdout helpers](subprocess-stdout.md) for successful text, byte, and JSON output. Run `node custom-test/subprocess-task/run.js` to verify that the child can make progress before the caller collects its result.
