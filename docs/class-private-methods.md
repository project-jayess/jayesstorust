# Private instance methods

Declare a private instance method with a `#` name. Code in the
declaring class can call it directly on `this` or another instance of
the same class. Nested functions keep access to the private name
through their lexical class scope.

```js
class Score {
  value = 0;

  constructor(value) {
    this.value = value;
  }

  #points() {
    return this.value;
  }

  sum(other) {
    return this.#points() + other.#points();
  }
}

function main() {
  const first = new Score(19);
  const second = new Score(23);
  return first.sum(second);
}
```

The compiler checks the receiver's class identity. Two classes can
declare the same private spelling independently. Within one class,
`points` and `#points` are distinct names, and duplicate private names
produce a diagnostic. Private methods live in class dispatch and stay
out of instance fields and key enumeration.

A call keeps its selected receiver if a generator suspends while
evaluating an argument. This slice supports direct instance calls.
Use [private fields](class-private-fields.md) for instance storage.
Class-side calls can use [private static methods](class-private-statics.md).
Public methods support [reads as callable values](class-method-values.md).

Run `node custom-test/class-private-methods/run.js` to compare the
transpile-only output with the native build. The executable in
`custom-test/class-private-methods/dist/` prints `42` after checking
calls on another instance, lexical access, and suspension.
