# Async tasks and scheduling

Today ordinary async bodies run when their one-shot task is consumed. Explicitly spawned async workers can make progress independently. The timer queue drives timed tasks and callbacks. [Current async behavior](../docs/async-await.md) · [Timer dispatch](../docs/timer-callbacks.md)

## Shared scheduler

1. Give pending task bodies an explicit suspension and wakeup path. Keep locals and captures used after `await` alive across suspension. Release temporaries already out of scope and run cleanup exactly once on completion or failure.
2. Drive timed waits, continuations, and scheduled callbacks through the same scheduler. A poll or wakeup must preserve argument evaluation order and avoid running the same continuation twice.
3. Preserve protected regions across suspension. A rejection must reach the `catch` around the await site, and `finally` must preserve Jayess cleanup and control-transfer rules. Verify await in cleanup as its own suspension case.
4. Integrate HTTP body producers with scheduler-backed progress after the model supports concurrently pending tasks. [HTTP follow-up](io-and-networking.md)

## Completion-order helpers

The current [batch helpers](../docs/async-batch.md) collect one-shot handles in input order. Preserve output positions when adding concurrent collection. Define when inputs begin, how a winner is selected, and who owns pending inputs after completion.

[`whenCancelled` and `sleepWithCancellation`](../docs/async-cancellation.md) already pump the timer queue and can wake on cancellation from native workers.

| Planned helper | Carried-forward behavior |
| --- | --- |
| `race(handles)` | Settle from the first completion, including a rejection. |
| `any(handles)` | Settle from the first successful result. If every input rejects, reject with an array of the rejection values. |
| `timeout(task, milliseconds)`, `withTimeout(task, milliseconds)` | Preserve the task outcome if it wins. If the deadline wins, reject with `"Jayess async operation timed out"`. |
| `withCancellation(task, token)` | Reject with the token's reason if cancellation wins. |
| `timeoutWithCancellation(task, milliseconds, token)` | Compose the same timer and cancellation behavior, releasing registrations when the result settles. |

Define behavior for empty inputs, tied completions, and already-cancelled tokens before exposing completion-order operations. The all-rejected result of `any` depends on [non-string exceptions](types-and-ownership.md#thrown-values).

Async methods depend on the [class model](classes.md). Top-level `await` needs [module initialization rules](modules.md#async-initialization). Jayess tasks and combinators remain explicit through `jayess:async`.
