# Iterator handles in generator completion

Use an iterator with cycle-safe storage as the shape example in
`iterator.completion(handle, example)`. Numeric ranges from `iter.range`,
owned iterators imported from Rust, and [stream chunk iterators](stream-chunks.md)
qualify. `iter.chain` preserves that property when both input cursors qualify.
A returned record or array can contain one of these cursors as well.

```js
import { range } from "jayess:iter";
import { completion, next } from "jayess:iterator";

function* keep(cursor) {
  try {
    return cursor;
  } finally {
    yield "cleanup";
  }
}

function main() {
  const cursor = range(19, 25, 4);
  const handle = keep(cursor);
  next(handle);
  const first = next(cursor);
  next(handle);
  const finished = completion(handle, cursor);
  const returned = finished.value;
  if (returned === null) { return 1; }
  const second = next(returned);
  return (first.value ?? 0) + (second.value ?? 0);
}
```

The returned handle is the original cursor. Each alias advances the same
position, including when an alias is pulled during yielding cleanup. The
completion is available once the generator finishes.

The compiler tracks whether an iterator could form an ownership cycle with
a Jayess generator. When an expression can select either a cycle-safe
cursor or a general generator cursor of the same item type, its result
loses the storage guarantee.
Both alternatives still support ordinary iteration and identity checks.

Run `node custom-test/generator-iterator-completion/run.js` to compare
the two compiler modes and check a chain of a numeric range and a Rust
iterator. The executable prints `42` and is saved in
`custom-test/generator-iterator-completion/dist/`.
