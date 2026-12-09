# Optional member calls

Use `receiver?.method(args)` or `receiver?.[key](args)` to call a
member on a nullable object. Jayess reads the receiver once and selects
the callable before evaluating arguments. A null receiver skips the key
and arguments. A missing or null member also skips the arguments and
produces null. A present member must have a compatible callable type.

```js
class Counter {
  base = 19;
  total(points) { return this.base + points; }
}

function score(counter, enabled) {
  const active = enabled ? counter : null;
  return active?.total(23) ?? 0;
}

function main() {
  return score(new Counter(), true);
}
```

Class methods retain their receiver. In a generator, the computed key
and call arguments can suspend independently. Once the member is
selected, the generator keeps that callable while an argument yields.
On resumption it finishes the arguments and invokes the saved callable.
[Generator call arguments](generator-call-arguments.md)

Run `node custom-test/optional-member-calls/run.js` to build the probe and
compare transpile-only Rust with the native build. Its executable checks
a bound class method, a computed key that changes during suspension, and
argument skipping on a null receiver. It prints `42` and exits with
status `42`.
