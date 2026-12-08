# Live captures of callback containers

A stored Jayess callback can retain a resizable array or mutable object
that itself stores callbacks. The captured container stays live, so
updates through an alias are visible to the stored callback.

```js
import * as array from "jayess:array";
import * as object from "jayess:object";

function main() {
  const jobs = array.mutable([() => 19]);
  const run = () => array.get(jobs, 1)?.() ?? 0;
  const handlers = object.mutable({ run });

  array.push(jobs, () => 42);
  return object.get(handlers, "run")?.() ?? 0;
}
```

The compiler records a capture depth for each supported callable. A
mutable container that holds callbacks starts one level above the
callback depth allowed by its slots. A callback that captures that
container inherits the higher depth, including through other callbacks
and aggregates. This prevents storing it back into the captured
container. The initial contents determine each container's slot types,
and aliases share those bounds.

These bounds apply to Jayess mutable arrays and objects. Native
callback registration uses its own capture checks.

Run `node custom-test/live-container-captures/run.js` to compare both
compiler modes and run the probe. Its executable is saved in the
probe's `dist/` directory and prints `42`.
