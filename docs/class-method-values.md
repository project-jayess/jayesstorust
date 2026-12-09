# Public method values

Read a public instance method with `instance.method` to create a callable
bound to that instance. The callable keeps the receiver alive if it
escapes its original scope. Reads and writes from the method use the
instance's live fields.

```js
class Score {
  total = 19;

  add(points) {
    this.total = this.total + points;
    return this.total;
  }
}

function makeAdder() {
  const score = new Score();
  return score.add;
}

function main() {
  const add = makeAdder();
  return add(23);
}
```

The receiver is selected when the method is read. Reassigning the source
variable later leaves the callable attached to the selected instance.
Each instance method read creates a callable with its own identity.
For a nullable instance, `instance?.method` returns either a bound
callable or `null`. A public static method read such as `Score.scale`
uses the declaring class and has the same identity rules as a named
function value.
Read a [computed method name](class-computed-keys.md) with literal string brackets.

Method values follow the existing callable rules for defaults, rest
parameters, and expected callback signatures. A method default can
read `this`. Pass a method value directly to a typed API such as
`map(items, instance.format)`, or store it for a later call.
[Callable parameters](functions.md) · [Array callbacks](array-callbacks.md)

Run `node custom-test/class-method-values/run.js` to build the probe.
The executable in `custom-test/class-method-values/dist/` prints `42`
after checking receiver retention, nullable reads, typed callbacks, and
static method values across an import.
