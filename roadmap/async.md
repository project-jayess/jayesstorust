# Async tasks and scheduling

Today ordinary async bodies run when their one-shot task is consumed. Explicitly spawned async workers can make progress independently. The timer queue drives timed tasks and callbacks. [Current async behavior](../docs/async-await.md) · [Timer dispatch](../docs/timer-callbacks.md)

[Native worker waits](../docs/async-worker-timers.md) wake for worker completion or the next callback deadline. Ordinary async bodies still need a suspension path that lets multiple bodies progress on one thread.

## Shared scheduler

1. Give pending task bodies an explicit suspension and wakeup path. Keep locals and captures used after `await` alive across suspension. Release temporaries already out of scope and run cleanup exactly once on completion or failure.
2. Drive timed waits, continuations, and scheduled callbacks through the same scheduler. A poll or wakeup must preserve argument evaluation order and avoid running the same continuation twice.
3. Preserve protected regions across suspension. A rejection must reach the `catch` around the await site, and `finally` must preserve Jayess cleanup and control-transfer rules. Verify await in cleanup as its own suspension case.
4. Integrate HTTP body producers with scheduler-backed progress after the model supports concurrently pending tasks. [HTTP follow-up](io-and-networking.md)

## Completion-order helpers

The current [batch helpers](../docs/async-batch.md) collect one-shot handles in input order. Preserve output positions when adding concurrent collection. Define when inputs begin, how a winner is selected, and who owns pending inputs after completion.

[`whenCancelled` and `sleepWithCancellation`](../docs/async-cancellation.md) already pump the timer queue and can wake on cancellation from native workers.

[`race`](../docs/async-race.md), [`any`](../docs/async-any.md), and the [timeout and cancellation controls](../docs/async-worker-controls.md) select outcomes from [ready tasks, scheduled delays, and native workers](../docs/async-scheduled-tasks.md). Extend input support to suspended async bodies as those bodies gain scheduler-backed execution.

[Async methods](../docs/class-method-suspension.md) already use deferred tasks. Top-level `await` needs [module initialization rules](modules.md#async-initialization). Jayess tasks and combinators remain explicit through `jayess:async`.
