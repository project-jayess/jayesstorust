# Suspending destructuring patterns

Inside a generator, a destructuring declaration or assignment can yield
while computing an object key, evaluating a default, or selecting a
member assignment target. The source is evaluated once. Entries then
run in pattern order, and earlier bindings are available to later keys
and defaults. Each resumed `yield` supplies `null`.

```js
import { completion, next } from "jayess:iterator";

function* score(record) {
  const {
    [(yield "key") ?? "score"]: base = (yield "fallback") ?? 19,
    ...rest
  } = record;
  return base + (rest.bonus ?? 0);
}

function main() {
  const cursor = score({ score: null, bonus: 23 });
  next(cursor);
  next(cursor);
  next(cursor);
  const result = completion(cursor, 0);
  return result.value ?? 1;
}
```

The first pull yields `"key"`. The second selects `score` and yields
`"fallback"` because that field is null. The third finishes with `42`.
If the projected field has a value, its default is skipped. Object rest
excludes keys selected earlier, including a selected field whose value
is null. The remaining fields are read when the rest entry is reached.

For destructuring assignments, the projected value and its default are
resolved before evaluating the destination. Earlier writes are visible
when the next entry runs. Counted `for` initializers and updates can use
suspending patterns, and a `for...of` pattern finishes binding each
element before its body starts.

Run `node custom-test/generator-patterns/run.js` to compare both compiler
modes and build the native probe. Its executable in `dist/` prints `42`
and exits with status `42`.
