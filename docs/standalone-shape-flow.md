# Shape inference in the standalone compiler

The standalone compiler collects shape evidence while lowering a project.
After linking all source modules, it resolves direct calls using the actual
argument shapes and checks class fields against the resulting layouts. The
same analysis runs for Rust-only generation and native builds.

```js
function startingPoints() { return 40; }

class Score {
  points = startingPoints();
}

function create() { return new Score(); }
function forward(score = create()) { return score; }

function main() {
  const score = forward();
  score.points = 42;
  return score.points;
}
```

The compiler infers `points` as a number from `startingPoints()` and resolves
the receiver through both factories. A string assignment produces a source
diagnostic before project files are written. The runtime checks writes from
bindings whose kind requires evaluation. [Class layout rules](standalone-class-layouts.md)

## Generator examples

```js
import { completion, next, receive } from "jayess:iterator";

function sample(useNumber) { return useNumber ? 0 : ""; }

function* echo() {
  return receive(yield "ready", sample(true));
}

function main() {
  const cursor = echo();
  next(cursor);
  next(cursor, "finished");
  const result = completion(cursor, sample(true));
  return result.value === "finished" ? 42 : 1;
}
```

`sample` supplies number and string alternatives. The example expression
still runs once at the usual time. The same matching rule handles
alternatives from fresh fixed arrays and records, including nested entries.
When part of a fresh example depends on a parameter or a runtime value,
the matcher checks that part against the corresponding field or item of
the evaluated example. Other parts keep their inferred alternatives.
[Generator behavior](standalone-generators.md)

The analysis follows immutable bindings, known callable values, awaited
results, and delegated generator completions. Recursive layouts that keep
growing and shared mutable aggregate fields can require runtime checks.
[Callable shapes](standalone-call-shapes.md) · [Ownership checks](standalone-ownership.md)

Run `node custom-test/standalone-shape-flow/run.js` and
`node custom-test/standalone-generator-shapes/run.js`. Both runners compare
Rust-only and native outputs, execute the programs, and save them under
the probe's `dist/` directory. Each executable prints `42`.
