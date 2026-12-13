# Callable shapes in the standalone compiler

The compiler follows known function values through aliases, parameters, and
closure captures. It resolves methods through the concrete receiver's
layout, including overrides, private methods, and `super`. An inherited
static method uses its declaring class as its receiver. The same evidence
supports field diagnostics and generator examples in both build modes.

```js
class Score { points = 0; }

class Factory {
  wrap(score) { return () => score; }
}

function forward(callback) { return callback(); }

function repeat(count, score) {
  if (count === 0) { return score; }
  return repeat(count - 1, score);
}

function main() {
  const method = new Factory().wrap;
  const retrieve = method(new Score());
  var result = repeat(3, forward(retrieve));
  result.points = 42;
  return result.points;
}
```

The analysis tracks the captured `Score` through the indirect calls and
recursive return. Assigning a string to `result.points` reports a source
diagnostic. An ordinary local keeps initializer evidence while its binding
has no reassignments. A reassignment through a closure also invalidates that
evidence.

Recursive calls combine return alternatives for each known argument and
receiver shape until the evidence stabilizes. Values that depend on unknown
dispatch targets, shared aggregate fields, or recursive layouts that keep
growing use runtime checks. [Generator examples](standalone-shape-flow.md#generator-examples)

Known argument and selector shapes also inform checks of unconditional
field writes in a callable's entry statements. [Caller-dependent field checks](standalone-caller-shapes.md)

Run `node custom-test/standalone-call-shapes/run.js`. It compares the
Rust-only and native projects, then saves an executable that prints `42`.
