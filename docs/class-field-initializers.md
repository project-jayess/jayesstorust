# Reading earlier fields during instance initialization

Each `new` evaluates instance field initializers once in declaration
order. An initializer can use `this.field` to read a field declared
earlier, including a field that holds a callable. Names outside that
access resolve in the class's module scope. The constructor body runs
after all field values are ready.

```js
const base = 19;

class Score {
  start = base;
  total = this.start + 23;
}

function main() {
  const score = new Score();
  return score.total;
}
```

Shared values retain their identity. If `shared = this.stats` follows
`stats = { value: 19 }`, both fields refer to the same object. A second
instance evaluates the literal again and receives an independent object.

During initialization, `this` is available for reads of earlier fields
through dot access. The compiler diagnoses forward reads and closures
that capture `this` during a field initializer. Constructors and methods
have the complete instance receiver, including method dispatch.

Run `node custom-test/class-field-initializers/run.js` to generate Rust
and build the native probe. The executable in
`custom-test/class-field-initializers/dist/` prints `42` after checking
evaluation order, constructor scope, and sharing between fields.
