# Private instance fields

Use `#name = value` to declare initialized private storage on an
instance. Code in the declaring class can read and write the field on
`this` or another instance of that class. Public and private fields
initialize together in declaration order, and a field initializer can
read earlier fields through `this`.

```js
class Score {
  #points = 19;
  startingPoints = this.#points;

  add(amount) {
    this.#points = this.#points + amount;
    return this.#points;
  }
}

function main() {
  const score = new Score();
  return score.add(23);
}
```

Aliases share private state. A second instance initializes its own
fields. Private and public spellings such as `#points` and `points`
are distinct, and private fields and methods share one namespace
within the class. String indexing, key enumeration, object spread, and
object rest see the public fields.

Assignments use the usual fixed-layout and ownership rules. A
suspending assignment keeps the selected instance across the yield.
Workers copy the complete instance when its fields are all
transferable, then access private state through the class as usual.
Private statics and inheritance remain on the [class roadmap](../roadmap/classes.md).

Run `node custom-test/class-private-fields/run.js` to compare Rust
output from both modes and build the native probe. The executable in
`custom-test/class-private-fields/dist/` prints `42` after checking
initializer order, public projections, worker copies, and suspension.
