# Saving operands across a generator yield

A generator can suspend in the right operand of an eager binary expression
or in a later template interpolation. It evaluates earlier operands and
interpolations once, in source order, then saves their values for the next
pull. The yielded operand runs after those evaluations. The resumed `yield`
supplies `null`, and the rest of the expression then runs.

```js
import { completion, next } from "jayess:iterator";

function* scores(state) {
  return state.score + ((yield "pause") ?? 23);
}

function main() {
  const state = { score: 19 };
  const iterator = scores(state);
  next(iterator);
  state.score = 0;
  next(iterator);
  const result = completion(iterator, 0);
  return result.value ?? 1;
}
```

The generator uses the saved `19`, so the executable exits with `42`.
Shared objects retain their identity in saved operands. A loop test captures
fresh operands on each evaluation. Counted updates and yielding cleanup
retain their usual order across `continue` and `throw`.

A subscript on an array or object binding can also suspend, as in
`items[(yield "index") ?? 0]`. The generator saves the receiver before
evaluating the subscript, then reads the selected slot on resumption. If
the binding is reassigned, the lookup still uses the saved receiver. Writes
to that receiver through another alias are visible when the slot is read.

[Chained reads on expression results](postfix-receivers.md) use the
same rules when a call or another member access produces the receiver.

An expression can [suspend multiple times](generator-expression-stages.md).
[Later array and object entries](generator-literal-entries.md) also save values
across suspension. [Lazy operands](generator-lazy-operands.md) suspend only when
the guard selects them. [Calls](generator-call-arguments.md) save their
callable and earlier arguments before suspension.

Run `node custom-test/generator-staged-operands/run.js` for operand and template
order. Run `node custom-test/generator-staged-control/run.js` for counted headers,
cleanup, and throws. Run `node custom-test/generator-index-operands/run.js` for
indexed receiver identity. The probes compare the generated Rust in both modes,
print `42`, and save an executable in each `dist/` directory.
