# Types, ownership, and exceptions

Keep the compiler's scope-based lifetime behavior consistent as new types and features land. [Current ownership model](../docs/compiler-architecture.md#scope-ownership)

## Type inference and callables

- Extend [recursive return inference](../docs/recursive-returns.md) from known paths and uses to further result shapes that depend on unresolved recursive calls. Keep inference deterministic and diagnose unstable shapes, including a returned record that embeds the entire previous result at every depth.
- Extend [rest parameters](../docs/functions.md) so one first-class variadic callable can accept different argument counts. Keep argument order, parameter defaults, and rest shape consistent across aliases and callback calls.

## Escape and capture rules

- Retain values that survive their original scope through returns, throws, exports, aggregate storage, captures, class initializers, or suspended execution. Keep non-escaping locals eligible for ordinary scope cleanup.
- A live mutable container that holds callbacks can later acquire the callback that captures it. Extend [verified capture safety](../docs/mutable-objects.md#stored-callbacks) only when such a cycle can be ruled out by the type or ownership model. Immutable snapshots already provide a bounded way to keep the current items.
- Worker handoff must keep transferred values valid independently of the caller's stack. Use the [current worker value rules](../docs/native-threads.md) to define which payloads can cross threads and how aliases behave.

## Thrown values

The [current exception surface](../docs/exceptions.md) carries strings. The original language design allowed Jayess values to be thrown, received by a local catch, rethrown, and recovered at an await site. Preserve their type and lifetime through unwinding. For local shared values, respect existing Jayess identity rules.

Establish payload typing and ownership for local throws first, then thread handoff and task rejections. A worker may propagate a payload only when the cross-thread value representation supports it. Verify explicit rethrows, cleanup replacing a pending outcome, and errors from failed workers. Keep unrelated Rust panics outside the Jayess catch path.
