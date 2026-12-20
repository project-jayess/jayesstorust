# Caller-dependent field checks

The standalone compiler follows direct and resolved indirect calls from
the executable entry point. It uses argument shapes and finite string
selectors to check reachable writes. It runs before either file build mode
writes project files.

```js
class Score {
  points = 19;
}

function update(target, field, value) {
  target[field] = value;
}

function main() {
  const score = new Score();
  const write = update;
  write(score, "points", 42);
  return score.points;
}
```

Passing a string as the third argument reports the class field mismatch
at the assignment in `update`. With several possible selectors or
call targets, the checker rejects a write when it can resolve every
choice and each is incompatible. A proven condition selects the
corresponding branch or ternary arm, including guards that return early.
When a branch remains uncertain, the checker continues where both paths
can fall through. Unresolved calls and control flow outside the analysis
keep their runtime checks.

The same check follows a known task through helper returns and parameters
to `await` or `waitSync`, including a stored `waitSync` function. It checks
the deferred body at the consumption site. Creating an unconsumed task
leaves its body deferred.

This also follows the guaranteed work inside composed tasks. With a fresh
fixed task list or an immutable `array.snapshot` of one, `allSettled` and
`allSettledConcurrent` check known pending inputs. `all` follows the first
input and continues past known scheduled successes. `race` and `any` can
follow a single known input. `finallyDo` checks its source and a known
cleanup callback at consumption. A consumed task stays consumed across
its aliases.

When a fixed object's field names are known, the compiler tracks them
through aliases and calls. A definitely missing field in an unconditional
write gets a source diagnostic. Known writes update the shared field
facts used by later reads. [Mutable field analysis](standalone-field-flow.md)

Run `node custom-test/standalone-caller-shapes/run.js` to compare the
generated projects and build a probe that prints `42`.
Use `node custom-test/standalone-task-shapes/run.js` for the composition probe.
