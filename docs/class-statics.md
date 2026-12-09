# Static fields, methods, and initialization blocks

Named classes can declare public static fields and methods with simple
names. Read and write fields through the class name. Call methods
directly on the class. Static methods, field initializers, and blocks can
use `this` to refer to their declaring class.
[Private static fields and methods](class-private-statics.md) use the
same class initialization and storage rules with lexical access.

```js
class Score {
  static total = 19;

  static {
    this.total = this.total + 2;
  }

  static add(points) {
    this.total = this.total + points;
    return this.total;
  }
}

function main() {
  return Score.add(21);
}
```

Static fields and blocks run in source order when module initialization
reaches the class declaration. Static storage belongs to the class in the
module's per-thread state. All instances see the same class-side state
through the class name, and instance fields keep their own storage. An
instance member and a static member can have the same name.

Fields become available after their initializers run and keep their
inferred value layouts. Static methods can be called during
initialization, including methods declared later in the body. A class
exported from one Jayess module can be used through a named import in
another module.

Run `node custom-test/class-statics/run.js` to generate Rust and build the
probe. The executable in `custom-test/class-statics/dist/` prints `42`
after checking initialization order and updates through an imported class.
Read a public static method as a [callable value](class-method-values.md).
Static fields and methods can use [computed names](class-computed-keys.md).
[Static inheritance](class-static-inheritance.md) provides public lookup
through a named base and supports `super` inside derived statics.
