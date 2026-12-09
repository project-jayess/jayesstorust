# Instance method calls in field initializers

A field initializer can call a public or private method on `this`.
The call runs during construction in field declaration order. It can
read or update fields that have already initialized, and the constructor
sees those updates on the same instance.

```js
class Score {
  #points = 19;
  total = this.#add(23);

  #add(amount) {
    this.#points = this.#points + amount;
    return this.#points;
  }
}

function main() {
  const score = new Score();
  return score.total;
}
```

During base field initialization, public method lookup still starts
from the most derived class. An override can use the fields already
available on the receiver. The compiler diagnoses direct access to a
field that is still pending. Private calls keep their declaring class's
scope. [Derived instances](class-instance-inheritance.md)

An initializer method can return data such as a scalar or a record
whose fields cannot retain the unfinished instance. The compiler
rejects results such as the receiver itself, a callable, or a deferred
task that could keep it alive through one of its own fields.

Run `node custom-test/class-initializer-methods/run.js` to compare
transpile-only and native-build output. The executable in
`custom-test/class-initializer-methods/dist/` prints `42` after checking
override dispatch, private calls, field order, and shared identity.
