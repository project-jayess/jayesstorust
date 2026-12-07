# Borrowed text in Rust collections

Jayess maps Rust `BTreeSet`, `HashSet`, `BinaryHeap`, `LinkedList`, and
`VecDeque` with `&str` elements to immutable string sequences. Rust
`Option<&str>` elements map to nullable strings. A collection parameter can
be passed by value or by shared reference and can itself be optional.

The generated call borrows each string from the Jayess argument until it
has converted the result. Jayess copies every returned string, including
those returned as `&'static str`. Input borrows must be call-scoped.
Vectors, slices, and boxed slices can contain [collections of borrowed
text](rust-borrowed-collection-rows.md).

For example, a function that returns references to its input can have this
Rust signature.

```rust
pub fn unique(values: BTreeSet<&str>) -> HashSet<&str>
```

A Jayess caller can pass a string array directly.

```js
const values = unique(["é", "a", "é"]);
```

Sets deduplicate by content and return elements in ascending order. Heaps
return greatest-first, and lists and deques preserve iteration order.

Run `node custom-test/rust-borrowed-collections/run.js` from the repository
root. The probe compares transpile-only output with compiled Rust, runs the
executable, and prints its path. A successful executable prints `42`.
