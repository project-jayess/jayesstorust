# Pulling async iterators

For an async iterator, `next(cursor)` from `jayess:iterator` returns a
single-use Jayess task. `await next(cursor)` or `waitSync(next(cursor))`
resumes the producer to its next suspension or completion. A yielded
item has `done: false`, including a yielded null. Later pulls of an
exhausted cursor return `{ done: true, value: null }`.

Aliases share the same producer and completion. One pull can be active
at a time. If another task consumes a pull while the first is waiting,
the overlapping pull rejects. When a race or a task control drops the
active pull, the producer stays suspended on the cursor. The next pull
resumes that producer with its local state and captures.

[`next(cursor, input)`](generator-input.md) supplies a value to the
previously suspended yield. The input is evaluated when the task is
created and delivered when the task is consumed.

`completion(cursor)` reads the typed return value after exhaustion.
The result contains `done` and `value`. Before completion, `value`
is null. A successful return preserves identity for shared values.
An escaping exception rejects the pull and exhausts the cursor.

Dropping the last cursor releases its retained state. Drive the
iterator to completion to run source-level cleanup pending after its
last yield. [Async generators](async-generators.md) ·
[Concurrent local tasks](async-local-scheduler.md)
