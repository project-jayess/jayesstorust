# Runtime-selected superclass calls

A derived method can use `super[key](...)` to call a public ancestor
method named by a string. Lookup starts at the immediate base. The
nearest declaration wins. Instance methods receive the original
instance, and static methods use their declaring class as `this`.

```js
class Base {
  add(value) {
    return value + 19;
  }

  double(value) {
    return value * 2;
  }
}

class Derived extends Base {
  calculate(operation, value) {
    return super[operation](value);
  }
}

function main() {
  const score = new Derived();
  return score.calculate("add", 23);
}
```

The compiler checks each visible method against the supplied
arguments and combines the possible return types. The key and
arguments evaluate once in source order. In a generator, a yield in
the arguments preserves the key already selected. An unknown key
raises a catchable Jayess error.

An ancestor member can also be read as a value. [Runtime-selected superclass member values](class-super-values.md) ·
[Instance inheritance](class-instance-inheritance.md) ·
[Static inheritance](class-static-inheritance.md)

Run `node custom-test/class-super-dispatch/run.js` to compare both
compiler modes and build the native probe. The executable checks
imported bases, shadowing, and suspension. It prints `42` and exits
with status `42`.
