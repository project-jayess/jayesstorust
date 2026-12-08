# Types, ownership, and exceptions

Keep the compiler's scope-based lifetime behavior consistent as new types and features land. [Current ownership model](../docs/compiler-architecture.md#scope-ownership)

## Type inference and callables

- [Recursive return inference](../docs/recursive-result-replay.md) rechecks unresolved calls after other paths establish a result shape. Recursive groups need type evidence, and growing shapes still receive a diagnostic.
- [First-class variadic callables](../docs/variadic-callables.md) support numeric rest arguments across aliases and higher-order calls. Extend rest element inference beyond numbers and support additional native callback projections.

## Escape and capture rules

- Retain values that survive their original scope through returns, throws, exports, aggregate storage, captures, class initializers, or suspended execution. Keep non-escaping locals eligible for ordinary scope cleanup.
- [Live callback-container captures](../docs/live-container-captures.md) use ordered storage bounds to rule out ownership cycles through Jayess collection writes. Immutable snapshots keep the callbacks present when the snapshot is taken.
- Worker handoff must keep transferred values valid independently of the caller's stack. Use the [current worker value rules](../docs/native-threads.md) to define which payloads can cross threads and how aliases behave.

## Thrown values

[Local catches](../docs/local-exceptions.md) accept typed payloads and preserve shared identity through rethrows and cleanup. [Explicit typed task rejections](../docs/typed-task-rejections.md) retain their values through task composition and checked recovery.

[Async bodies](../docs/async-worker-rejections.md) infer escaping typed rejections. Native async workers propagate payloads supported by the cross-thread value representation.

[Ordinary functions and closures](../docs/typed-function-throws.md) carry inferred throw types. [Synchronous thread joins](../docs/thread-typed-throws.md) transfer supported thrown values and distinguish native panics from Jayess exceptions.

[Recursive call cycles](../docs/recursive-throws.md) recheck typed throws and task rejections until their payload types stabilize. Extend throw inference to native callback contracts that expose typed failures.
