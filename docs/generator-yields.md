# Jayess generators

A named `function*` declaration can contain direct `yield expression;` statements. Calling the function returns a generator handle. `for...of` evaluates each yield only when it requests the next item. A bare `yield;` suspends the generator and emits `null`. When stepped with `iterator.next`, that item has `done: false`.

```js
function* values(first) {
  yield first;
  yield null;
  yield 23;
}

function main() {
  var total = 0;
  for (const value of values(19)) { total = total + (value ?? 0); }
  return total;
}
```

Aliases share a cursor. A loop can break and leave later yields available to another loop. If a yield throws, the exception propagates and the generator is exhausted. Ending the body also exhausts the handle.

[Direct yield expressions](generator-yield-values.md) also work in initializers, assignments, and returns. A [member assignment](generator-assignment-targets.md) can suspend while computing its subscript.

Use a direct `yield* source;` statement to delegate to a Jayess generator or Rust iterator handle. The parent evaluates the source when it reaches the statement, then pulls one item at a time from that handle before continuing to its own next yield. The delegated handle keeps its shared cursor. A failure from the delegated iterator propagates and exhausts the parent.

`yield*` also accepts every other value supported by `for...of`. Fixed array slots are read as iteration advances, and resizable arrays are snapshotted when delegation begins. Strings yield one Unicode scalar at a time. Empty fixed arrays contribute no items.

[Delegated returns](generator-delegated-return.md) forward a child generator's completion value through `return yield* source;`.
[Delegated expressions](generator-delegated-values.md) can use completion values in an enclosing expression.

Anonymous generator expressions use `function* () { ... }` and capture outer bindings like ordinary function expressions. Generator declarations and expressions can use `return expression;` or `return;` before the end of a block. The expression runs when iteration advances to that return. Its value is discarded by `for...of`, and iteration ends.

An unconditional return, throw, break, or continue ends its immediate block. Later statements in that block are parsed for syntax and excluded from lowering. Unreachable yields do not change the iterator's element type.

Generator locals can be declared before, between, or after yields. Their initializers, including destructuring, run when iteration reaches the declaration. A local is visible to later statements in the same block, and a mutable local keeps its current value across suspension. A final group of statements runs as iteration reaches the end.

Generator bodies can contain braced `if`, `else if`, and `else` branches with yields, delegated yields, and branch-local declarations before suspension. The condition runs when iteration reaches the branch. Once chosen, that branch can suspend and resume without testing its condition again. Alternative branches can yield different types. Type inference can conservatively include `null` for a branch that yields no values.

Braced `while`, `do...while`, and counted `for` loops can contain yields. Each iteration gets fresh body locals and can suspend several times. A `do...while` enters its body before testing. A counted `for` runs its initializer on entry and its update after each body finishes. Suspending at a yield leaves the condition and update pending until iteration resumes.

A [direct yield in the loop condition](generator-yield-loop-tests.md) suspends the test itself.

Braced `for...of` and `for...in` use the usual value and key iteration rules. The generator creates a fresh binding for each item, including destructured bindings. It finishes the current body before advancing the source.

A generator branch or loop body can also be a single statement, such as `if (ready) yield value;` or `for (const value of source) yield value;`. An `else` attaches to the nearest unmatched `if`. A semicolon alone is an empty body. Use braces for declaration statements and bodies with several statements.

Standalone braced blocks can declare locals and yield from their own scope. The block starts when iteration reaches it. Its locals survive suspension and can shadow outer names without changing them.

A direct `throw "message";` runs only when iteration reaches it. An uncaught string failure exhausts the generator and propagates to the caller. A generator can use braced `try/catch` to handle a Jayess exception raised after suspension. Both the protected block and the handler can yield, and [local catches can receive typed payloads](generator-local-exceptions.md).

With `try/finally` or `try/catch/finally`, cleanup runs as iteration advances after the protected block or handler. Cleanup can yield. A pending exception resumes after cleanup finishes, unless cleanup throws a replacement. Breaking a consuming loop leaves the generator suspended, so cleanup runs if a later pull reaches it.

A `continue` in a counted `for` runs the update before retesting. An enclosing `finally` block can yield before the transfer resumes. Generator catch handlers receive Jayess exceptions, and loop control transfers pass through to the targeted loop.

A generator `switch` evaluates its discriminant once when iteration reaches it. [Case labels can suspend](generator-yield-case-labels.md) before the switch selects an arm. The selected arm can also yield and follows the ordinary [switch rules](control-flow.md). A `break` leaves the nearest switch or loop. A `continue` inside a switch targets the enclosing loop. Cleanup can yield before either transfer completes.

Prefix a generator statement with a label such as `outer: { ... }` or `branch: if (ready) { ... }`. Put declarations inside a labeled block. `break outer;` exits the named statement. An unlabeled `break` targets the nearest enclosing loop or switch, and `continue outer;` requires a loop label. Multiple labels on one statement, such as `restart: outer: while (ready) { ... }`, name the same target. A labeled transfer waits for enclosing `finally` blocks, including cleanup that yields. Labels are scoped to the statement they name.

A nested `return` exits the whole generator after enclosing cleanup finishes. A return from a `finally` block replaces an earlier pending outcome. Return expressions are evaluated for their effects, and `for...of` discards their values.

Use [`iterator.next`](iterator-next.md) to advance a generator manually. After exhaustion, use `iterator.completion(handle)` to read an explicit scalar or byte-buffer return. The value is retained across repeated reads. A return from `finally` replaces the pending completion.

Run `node custom-test/generator-yields/run.js` to verify lazy evaluation, continuation, failed yields, and transpile-only output. The probe saves its native executable under `dist`.

Run `node custom-test/generator-bare-yield/run.js` to verify that a bare yield produces an item before exhaustion. The executable prints `42` and is saved under `custom-test/generator-bare-yield/dist/`.

Run `node custom-test/generator-delegation/run.js` to verify delegation and continuation across a loop break.

Run `node custom-test/generator-value-delegation/run.js` to verify fixed arrays, resizable arrays, immutable sequences, and Unicode strings.

Run `node custom-test/generator-expressions/run.js` to verify captured state and lazy evaluation of a final return.

Run `node custom-test/generator-local-state/run.js` to verify lazy local initialization, mutation across yields, and trailing statements.

Run `node custom-test/generator-branches/run.js` to verify lazy conditional selection and mixed yield types.

Run `node custom-test/generator-switch/run.js` to verify yields in selected switch arms, switch breaks, loop continues, and yielding cleanup.

Run `node custom-test/generator-completion/run.js` to verify scalar completions, delegation, and return replacement in `finally`.

Run `node custom-test/generator-buffer-completion/run.js` to verify that a byte-buffer completion preserves identity across yielding cleanup.

Run `node custom-test/generator-container-completion/run.js` to verify shape-checked completion for mutable containers and immutable sequences.

Run `node custom-test/generator-while/run.js` to verify lazy condition testing and suspension inside a loop.

Run `node custom-test/generator-loop-forms/run.js` to verify post-test loops and deferred counted-loop updates.

Run `node custom-test/generator-iterable-loops/run.js` to verify destructured value iteration, key order, and resumption.

Run `node custom-test/generator-blocks/run.js` to verify nested scopes, shadowing, and resumed block state.

Run `node custom-test/generator-throw/run.js` to verify a deferred throw and exhaustion after delegated failure.

Run `node custom-test/generator-catch/run.js` to verify recovery after suspension and continuation after the handler.

Run `node custom-test/generator-finally/run.js` to verify cleanup yields and exception ordering.

Run `node custom-test/generator-loop-transfers/run.js` to verify nested loop targets, counted updates, and yielding cleanup.

Run `node custom-test/generator-nested-return/run.js` to verify nested completion and cleanup precedence.

Run `node custom-test/generator-early-transfer/run.js` to verify early returns and loop breaks followed by unreachable yields.

Run `node custom-test/generator-labels/run.js` to verify labeled transfers through nested loops, switches, and yielding cleanup.

Run `node custom-test/generator-block-labels/run.js` to verify block labels and yielding cleanup in both compiler modes. The probe prints `42` and saves its executable under `custom-test/generator-block-labels/dist/`.

Run `node custom-test/generator-statement-labels/run.js` to verify labeled breaks out of conditionals and try statements. The probe prints `42` and saves its executable under `custom-test/generator-statement-labels/dist/`.

Run `node custom-test/generator-single-statement/run.js` to verify single-statement branches and loops, including nested `else` clauses.
