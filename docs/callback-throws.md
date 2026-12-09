# Typed exceptions from synchronous callbacks

Array traversal, array sort comparators, and iterator traversal call
their callbacks synchronously. A `throw` in the callback exits the
operation, with the thrown value available to an enclosing `catch`.
The compiler tracks its type through ordinary calls, local generator
catches, and async task rejections.

```js
import { isArray, map } from "jayess:array";

function main() {
  const reason = [19, 23];
  try {
    map([1, 2], (value) => {
      if (value === 2) { throw reason; }
      return value;
    });
  } catch (caught) {
    if (isArray(caught) && caught === reason) {
      return caught[0] + caught[1];
    }
  }
  return 1;
}
```

The caught array retains its identity. An iterator traversal that throws
has consumed the item passed to the callback, and another pull starts at
the following item. APIs that store callbacks for later execution have
their own exception contracts. Timer callbacks deliver non-string
failures through the completion task. [Typed timer failures](timer-typed-failures.md)

Run `node custom-test/callback-throws/run.js` to compare transpile-only
and native-build output. The executable in `custom-test/callback-throws/dist/`
prints `42` after checking all three catch contexts.
