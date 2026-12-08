# Typed task rejections

`rejected(value)` from `jayess:async` creates a single-use task with the
value's rejection type. A shared value keeps its identity through the
rejection. `catchError` receives the rejection in its recovery callback.
`await` and `waitSync` can deliver the value to a local `catch`. The
recovery binding can also receive a string, such as the error from
consuming an already-used task.

```js
import { catchError, rejected, waitSync } from "jayess:async";
import { isArray } from "jayess:array";

function main() {
  const scores = [19, 23];
  const task = catchError(rejected(scores), reason => {
    if (isArray(reason)) { return reason[0] + reason[1]; }
    return 1;
  });
  return waitSync(task) ?? 1;
}
```

- `all` and `race` can propagate a typed reason. `allSettled` keeps the
  original reason in each rejected entry. Use `status` to identify a
  rejection whose payload is `null`.
- `finallyDo` preserves the pending reason when cleanup succeeds.
  A rejection in cleanup replaces it. `retry` can retry a typed failure.
- Timeout and cancellation controls preserve the task's reason when the
  task wins. Their own timeout and cancellation reasons are strings.
- A typed rejection that escapes `await` or `waitSync` in an async body
  becomes a rejection of that body’s task. In synchronous code,
  `waitSync` can rethrow the typed value to an enclosing caller.
- [Async workers](async-worker-rejections.md) transfer eligible rejection
  values. Use `catchError` to recover before handing a task to a native
  callback API that expects string failures.

Run `node custom-test/typed-task-rejections/run.js` to compare both compiler
modes and run the native probe. The saved executable prints `42` and exits
with status `42`.
