# Classes in the standalone compiler

Declare named classes at module scope. Use `new` with a class name or an
imported class. A derived class names an earlier local class or an
imported class in `extends`. An explicit derived constructor starts
with `super(...)`. A default constructor forwards its arguments.

```js
class Score {
  #total = 19;

  add(points) {
    this.#total = this.#total + points;
    return this.#total;
  }
}

class Round extends Score {
  add(points) {
    return super.add(points);
  }
}

function main() {
  const add = new Round().add;
  return add(23);
}
```

Base and derived fields initialize on one receiver. Instance field
initializers can read earlier fields or call a method on the receiver.
Reading or assigning a pending field raises a Jayess error. Known
initializer value kinds are checked on assignment. Private names are
resolved in their declaring class and are excluded from public projections.

Static fields and blocks run at the class declaration's position in
module initialization. Inherited static fields share their declaring
class's storage. Static methods use that class as `this`. Instance
method values retain the selected receiver after their original scope
exits. This also works for async methods and for closures that use `this`.

[Computed declarations](standalone-class-keys.md) share the member lookup
with named declarations. Generator methods keep their receiver across
pulls. Known layout checks apply to inherited fields and immutable
instance aliases. [Standalone generators](standalone-generators.md) ·
[Standalone class layouts](standalone-class-layouts.md)

Run `node custom-test/standalone-classes/run.js` to build the cross-module
probe. The executable under `dist/` prints `42`.
