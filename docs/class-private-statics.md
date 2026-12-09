# Private static fields and methods

Use `static #name` for a class-side field or method. Code inside the
declaring class can use `ClassName.#name`, and static methods and blocks
can use `this.#name`. An instance method can access the same static state
through the class name.

```js
class Counter {
  static #points = 16;

  static {
    this.#add(3);
  }

  static #add(amount) {
    this.#points = this.#points + amount;
    return this.#points;
  }

  static add(amount) {
    return Counter.#add(amount);
  }
}

function main() {
  return Counter.add(23);
}
```

Private and public static fields initialize in source order with static
blocks. Static methods can run during initialization and use fields that
are already initialized. Static state belongs to the declaring module
on each thread. An assignment can suspend while computing its value
and then write the same class field when the generator resumes.

The declaring class uses one namespace for private names across fields,
methods, and instance and static declarations. The compiler checks that a
private static access uses its declaring class, even when another class
declares the same spelling. A module can expose operations on private
state through a public method.

Run `node custom-test/class-private-statics/run.js` to compare Rust from
both compiler modes and build the probe. The executable in
`custom-test/class-private-statics/dist/` prints `42` after checking
initialization order, shared static state, and suspension.
