# Deferred tasks in generator completion

A task from an ordinary async function or expression can be a generator
completion value when its lexical captures are safe to retain. The
compiler checks the full captured binding types, including writable
fields. The task stays deferred until the caller consumes it.

```js
import { delay, waitSync } from "jayess:async";
import { completion, next } from "jayess:iterator";

function* keep(task) {
  return task;
}

function main() {
  const state = { score: 19 };
  const read = async () => {
    await delay(null, 0);
    return state.score;
  };
  const task = read();
  const cursor = keep(task);
  next(cursor);
  const result = completion(cursor, task);
  const returned = result.value;
  if (returned === null) { return 1; }
  state.score = 42;
  return waitSync(returned);
}
```

Both aliases refer to the original one-shot task. Captured records and
mutable bindings keep their usual live semantics. The same check applies
to callbacks stored by `retry`, `catchError`, and `finallyDo`.
`catchError` and `finallyDo` also require a cycle-safe input task for
the combined task to qualify.

When a branch selects between compatible async callables, the selected
function can still be called. Its returned task qualifies for completion
only if every alternative carries the storage guarantee.

A callback that captures a general generator cursor lacks the storage
guarantee. A deferred body that captures a writable record containing a
task slot also lacks it. Ready and rejected tasks that keep such a
record follow the same rule. Writing a task derived from one of them
into the captured slot could form a cycle. These tasks still have their
ordinary awaiting behavior.

Run `node custom-test/generator-deferred-completion/run.js` to compare
both compiler modes and build the native probe. Its executable in
`custom-test/generator-deferred-completion/dist/` prints `42`.
