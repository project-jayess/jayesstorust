# Derived instances

`new Derived(...)` allocates one receiver for the entire class chain.
`super(...)` initializes the base fields and runs the base constructor
on that receiver. The derived fields then initialize in declaration order
before the rest of the derived constructor runs.

```js
class Base {
  points = 0;

  constructor(points) {
    this.points = points;
  }

  score() {
    return this.points;
  }
}

class Derived extends Base {
  bonus = this.points + 4;

  constructor(points) {
    super(points);
  }

  score() {
    return super.score() + this.bonus;
  }
}

function main() {
  const value = new Derived(19);
  return value.score();
}
```

An explicit derived constructor starts with one `super(...)` call.
A derived class without a constructor forwards its arguments to the
base constructor, which applies its own parameter defaults.

Ordinary calls start lookup at the instance's most derived class.
`super.name` and `super["name"]` select a method from the immediate
base chain while retaining the original receiver. Inherited private
fields keep their declaring class's scope, even if a descendant uses
the same private name.

A direct call can also select its method with a runtime string.
[Runtime-selected superclass calls](class-super-dispatch.md)

The backend checks field layouts before emitting the receiver. A public
field redeclared by a descendant uses the inherited field's type and
can read its previous value during initialization. A direct read or
write of an uninitialized field raises a Jayess error. Instance method
calls can dispatch during a base constructor, when derived fields are
still pending. Base field initializers can also dispatch on that same
receiver. [Initializer method calls](class-initializer-methods.md)

Run `node custom-test/class-instance-inheritance/run.js` to compare both
compiler modes and build the probe. Its executable prints `42` after
checking imported bases, field order, dispatch, and shared identity.
