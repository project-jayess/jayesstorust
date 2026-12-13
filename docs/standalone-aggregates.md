# Standalone aggregate spread and local patterns

The standalone compiler supports fixed array and object literal spread.
Entries run left to right. A spread copies the immediate entries before
the next expression runs, and nested arrays and objects retain their
identity. A later object entry replaces an earlier field with the same key.

```js
const user = { name: "Victor", active: false };
const updated = { ...user, active: true };
const scores = [10, ...[20, 30]];
```

Local `var` and `const` declarations can bind array positions, object
fields, aliases, nested patterns, and a final rest binding. Each declaration
evaluates its source once. Defaults run for `null` and missing entries and
can use earlier bindings. Rest creates a new aggregate that retains any
nested values it copies. The same patterns work in classic `for` and `for...of` headers.

```js
function main() {
  const [first, ...remaining] = [10, 20, 30];
  const { active, ...profile } = { name: "Victor", active: false };
  const [{ title = "Untitled" } = {}, , ...tail] = [];
  return first;
}
```

These forms accept fixed arrays and records. Object declaration patterns
accept identifier keys and bracketed string literals. Computed key
expressions, assignment patterns, and parameter patterns remain in the Node.js
compiler. [Jayess aggregate semantics](aggregates.md)

Run either probe from the repository root. Each generates Rust, builds the
same source, and runs an executable that prints `42`.

```sh
node custom-test/standalone-spread/run.js
node custom-test/standalone-patterns/run.js
```
