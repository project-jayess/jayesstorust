# Class layouts in the standalone compiler

The compiler records named members and finite computed keys as it links
each class. Known duplicate names and inherited computed-name collisions
produce source diagnostics. When a class uses a runtime string key, the
program checks the selected name at class definition.

Known public instance fields keep their value kind when redeclared in a
derived class. Static fields keep their declaring class's layout when
inherited and can have a different kind when shadowed.

```js
class Base {
  points = 19;
}

class Round extends Base {
  points = this.points + 4;
}

function main() {
  const round = new Round();
  round.points = 42;
  return round.points;
}
```

A direct construction, alias with a known initializer, or factory result
lets member reads and writes use the known class layout. Bound calls keep
the receiver's layout and can use it when analyzing a method body. Field
initializers also use known return kinds. The compiler checks definite
incompatibilities during transpilation, and the runtime checks dynamically
resolved writes. [Standalone shape inference](standalone-shape-flow.md) · [Callable shapes](standalone-call-shapes.md)

Run `node custom-test/standalone-class-layout/run.js` to build the
cross-module inheritance probe. The executable under `dist/` prints `42`.
