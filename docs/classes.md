# Named classes and instance methods

Declare a named class at module scope and use `new ClassName(...)` to
create an instance. Each declared field has an initializer. The
initializers run in declaration order, in the class's module scope, for
each new instance. The constructor body runs after the fields are
initialized. Its `this` refers to the new instance.

```js
class Score {
  total = 0;

  constructor(start = 19) {
    this.total = start;
  }

  add(points) {
    this.total = this.total + points;
    return this.total;
  }
}

function main() {
  const score = new Score();
  const alias = score;
  alias.add(23);
  return score.total;
}
```

Aliases share the instance and observe the same field writes. Each
instance has its own storage. Fields keep their inferred layouts and
can be read, written, and destructured using the fixed object rules.
A bare return exits a constructor with its instance.

Call a method directly on a binding with a known class type, as in
`score.add(23)`. Methods can call other methods through `this`.
[Public method values](class-method-values.md) can retain an instance
for a later call.
[Private fields](class-private-fields.md) and [methods](class-private-methods.md)
use `#` names scoped to their declaring class.
Arrow functions created inside methods can capture `this` and keep
the receiver alive. If an argument suspends in a generator, the
already selected receiver is retained across the yield.

Named classes can be exported and imported by other Jayess modules.
Use [partial classes](partial-classes.md) to split one class across declarations.
Constructors are synchronous. Methods with simple names can also return
[generator cursors and async tasks](class-method-suspension.md). Field
initializers use module bindings and can [read earlier fields](class-field-initializers.md).
[Computed member names](class-computed-keys.md) use string expressions evaluated at class definition.
See [class statics](class-statics.md)
for class-side fields, calls, and initialization. The
[derived instance guide](class-instance-inheritance.md) covers base
construction and instance `super`.

Run `node custom-test/classes/run.js` to compare transpile-only and
native output. The probe exercises cross-module method calls, instance
identity, and suspended arguments. Its executable in
`custom-test/classes/dist/` prints `42`.
