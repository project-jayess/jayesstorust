# Static class inheritance

A named class can extend a Jayess class declared earlier in the same
module or imported from another module. Public static lookup uses the
first matching member along the class and its base chain. An inherited
field shares the declaring class's storage. A field declared in the
derived class takes precedence.

```js
class Base {
  static points = 19;

  static total(extra) {
    return this.points + extra;
  }
}

class Derived extends Base {
  static points = 23;
  static ready = super["total"](this.points);
}

function main() {
  return Derived.ready;
}
```

In a derived static method, field initializer, or initialization block,
`super.name` and `super["name"]` start public member lookup at the
immediate base. A selected static method uses its own declaring class as
`this`. Private statics stay in their declaring class. Local base
initialization runs before derived initialization in source order.

Direct superclass method calls accept a runtime string key. Lookup
honors field shadowing in each class. [Runtime-selected superclass calls](class-super-dispatch.md)

Read and call through `super`. Assign a public static field through the
ordinary class name. [Derived instances](class-instance-inheritance.md)
share a receiver through base and derived construction.

Run `node custom-test/class-static-inheritance/run.js` to compare both
compiler modes and run the probe. It checks multi-level imported bases,
shadowing, shared static field writes, and a `super` call across a yield.
The executable prints `42`.
