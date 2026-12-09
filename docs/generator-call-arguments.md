# Yielding in call arguments

A generator can suspend while evaluating a call argument. The compiler
selects the callable and evaluates earlier runtime arguments once, in
source order. It saves those values for the pending call. A preceding
fixed-array spread saves its slots at that point, and contained objects
keep their identity.

```js
import { completion, next } from "jayess:iterator";

function add(left, right) {
  return left + right;
}

function* total(base) {
  return add(...base, (yield "right operand") ?? 23);
}

function main() {
  const base = [19];
  const iterator = total(base);
  next(iterator);
  base[0] = 0;
  next(iterator);
  const result = completion(iterator, 0);
  return result.value ?? 1;
}
```

The call uses the saved `19`, so the executable exits with `42`. After the
yield supplies `null`, the argument expression finishes, the remaining
arguments run, and then the call executes. Direct functions still specialize
by argument type, and named or inline callbacks retain contextual typing.

An optional call such as `callback?.((yield "argument") ?? 42)` evaluates
its receiver first. A null receiver skips every argument. A present
receiver remains selected through suspension, even if another binding
later supplies a different callable. A call can
[suspend multiple times](generator-expression-stages.md) while evaluating
its arguments. The same rules apply to call statements inside a generator.

[Optional member calls](optional-member-calls.md) can suspend while
selecting a computed key and while evaluating arguments.

Run `node custom-test/generator-call-arguments/run.js` for evaluation order
and typed callbacks, `node custom-test/generator-call-target/run.js` for
live module bindings and spread slots, and `node custom-test/generator-optional-call/run.js`
for optional calls. Each compares both build modes, prints `42`, and saves
the native executable in its `dist/` directory.
