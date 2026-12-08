# Suspending assignments in generators

A member assignment on an array or object binding in a generator can
suspend in its subscript and in its right-hand value. The write runs
after both operands finish evaluating.

```js
import { completion, next } from "jayess:iterator";

function* update(record) {
  record[(yield "key") ?? "score"] = (yield "value") ?? 42;
  return record.score;
}

function main() {
  const record = { score: 0 };
  const iterator = update(record);
  next(iterator);
  next(iterator);
  next(iterator);
  const final = completion(iterator, 0);
  return final.value ?? 1;
}
```

Jayess evaluates the receiver once, then evaluates the subscript. The
first pull yields `"key"`. The second pull resumes with `null`, selects
`"score"`, and yields `"value"`. The third pull resumes the value and
writes `42` to the saved receiver and key. The compiler borrows the
selected slot when performing the write. The usual rules for slot
types, fixed array bounds, and ownership apply.

The same order applies to a member assignment in the initializer or
update of a counted `for`. When the body completes or takes a `continue`,
pending cleanup runs before the update starts. A destructuring
assignment can also suspend in its right-hand value. Destructuring
starts after that value resumes, and [the pattern itself can
suspend](generator-patterns.md) during projection or assignment.

Run `node custom-test/generator-assignment-targets/run.js` or
`node custom-test/generator-assignment-headers/run.js`. Each compares the
Rust emitted by both compiler modes, then runs the executable in its
`dist/` directory. Both print `42` and exit with status `42`.
