# Runtime-selected superclass member values

Read `super[key]` with a string expression to look up a public member
from the immediate base chain. A missing key produces null. The key
evaluates once. Instance reads return a method bound to the original
receiver. Static reads return the current inherited field value or
the selected static method. The nearest static declaration takes
precedence.

```js
class Base {
  points = 19;

  add(amount) {
    return this.points + amount;
  }

  subtract(amount) {
    return this.points - amount;
  }
}

class Derived extends Base {
  score(key) {
    const selected = super[key];
    return selected?.(23) ?? 0;
  }
}

function main() {
  const score = new Derived();
  return score.score("add");
}
```

The result type combines null and the visible members' inferred types.
An optional call needs a common callable signature. A direct
`super[key](...)` call checks candidate methods with the arguments
supplied to that call. [Runtime-selected superclass calls](class-super-dispatch.md)

Run `node custom-test/class-super-values/run.js` to compare both
compiler modes. The native probe checks bound receivers across yields,
inherited static storage, and missing keys. It prints `42` and exits
with status `42`.
