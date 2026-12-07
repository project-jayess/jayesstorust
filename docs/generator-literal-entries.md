# Yielding between literal entries

A generator can suspend in a later array element, object property, or
spread operand. It evaluates earlier entries once, in source order. A spread
copies its slots as soon as it runs. Changing those slots between pulls
leaves the saved copy intact, and nested objects retain their identity.

For a computed object property, the key runs before its value. A yield in
the value preserves the already selected key. A yield in the key resumes
before evaluating the value. The key expression must still resolve to a
finite set of strings during transpilation.

```js
import { completion, next } from "jayess:iterator";

function* scores(items) {
  return [...items, (yield "more") ?? 23];
}

function main() {
  const items = [19];
  const iterator = scores(items);
  next(iterator);
  items[0] = 0;
  next(iterator);
  const result = completion(iterator, [0, 0]);
  const pair = result.value;
  if (pair === null) { return 1; }
  return pair[0] + pair[1];
}
```

The copy retains `19`, so the executable exits with `42`. Object spread
follows the same [presence rules](aggregate-spread.md), including the
difference between an absent field and a present `null`. Use one suspending
yield per evaluated expression path.

Run `node custom-test/generator-array-entries/run.js` and
`node custom-test/generator-object-entries/run.js` to compare both compiler
modes and run the probes. Each prints `42` and saves its executable in `dist/`.
