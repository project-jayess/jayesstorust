# Switch case expressions

A `case` label can compute its value with an ordinary Jayess expression.
The switch saves its discriminant once. It evaluates labels in source
order and selects the first match using Jayess equality. It skips later
labels after a match and uses `default` when every label fails.

```js
function score(value, base) {
  switch (value) {
    default: return 0;
    case base + 1: return 19;
    case base + 2: return 42;
  }
}
```

Labels run in the enclosing scope. Each selected body runs in its own
scope and finishes without falling through. Labels can call functions
and observe effects from earlier tests. In a generator, a label can
suspend before determining its value. The saved discriminant remains
available after resumption. [Suspending case labels](generator-yield-case-labels.md)

Run `node custom-test/switch-case-expressions/run.js` to verify ordinary
and generator switches in both compiler modes. Generated Rust and build
files go into `temp/`. The executable in
`custom-test/switch-case-expressions/dist/` prints `42` and exits with
status `42`.

The standalone compiler supports ordinary switches, including computed
labels and `break` or `continue` across `finally`. Run
`node custom-test/standalone-switch/run.js` to compare its source-only and
native builds. The executable prints `42`.
