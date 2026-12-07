# Subprocess cancellation

Import `createCancellationToken`, `cancel`, `isCancelled`, and `cancellationReason` from `jayess:async`. A new token is active and its reason is `null`. The first call to `cancel(token, reason?)` records a string reason, defaulting to `"cancelled"`. All aliases observe the same state.

Pass `{ cancellationToken: token }` in subprocess options. Multiple children can share a token. If the token is already cancelled when `spawn` or `runSync` checks it, the call throws the recorded reason before launching the command. For a running direct child, cancellation requests termination. When termination succeeds, `join` reports `killed: true` and `timedOut: false` with the captured output. A child that has already finished keeps its original result.

Use `spawn` to call `cancel` from the same Jayess thread before joining. With `runSync`, pass the same token to a [native worker](native-threads.md) so that it can cancel the child while the calling thread waits. A terminated `runSync` call returns the same completion flags as `join`.

Run `node custom-test/subprocess-cancellation/run.js` to build and run the probe. It checks source-only emission and saves the executable in the probe's `dist` directory.

Run `node custom-test/thread-cancellation/run.js` to verify that a worker can cancel a blocking `runSync` after the child starts.

The same tokens can drive [cancellation waits and cancellable sleep](async-cancellation.md).
