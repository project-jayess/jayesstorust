# Control flow

The compiler uses Jayess truthiness in `if`, `while`, `do...while`, and classic `for` tests. Loop bodies use braces.

## Conditional expressions

A null comparison can narrow a local binding inside the selected arm
of `condition ? yes : no`, including when the expression is returned.

```js
function score(item) {
  return item === null ? 0 : item.score;
}
```

For a compound condition, the binding narrows only if every path to that
arm establishes the same fact. [Recursive return inference](recursive-guard-evidence.md)
also uses guards to recover field types during replay.

## Loops

A classic `for` initializer can assign an existing binding or declare a new `var` or `const`, including a destructuring declaration. Bindings declared in the header are visible in the test, update, and body and go out of scope after the loop. An omitted test is always true. The update can be an assignment or a call. Standalone `index++` and `index--` update a numeric binding, including in the `for` update.

```js
var total = 0;
for (var [index, step] = [0, 2]; index < 5; index++) {
  if (index === 1) { continue; }
  total = total + index * step;
}
```

`continue` in a `for` loop runs its update before the next test. In `do...while` it runs the test after the body. `break` leaves the innermost loop or switch. Control transfers stay within their function.

## Iterable loops

`for (const value of source)` visits fixed array values in index order or strings in Unicode scalar order. `for (const key in source)` visits fixed object keys in declaration order or array indices as strings. The source expression is evaluated once. Array elements are read as each iteration begins, so an update through an alias can affect a later iteration.

Either loop accepts a `var` or `const` declaration, including a binding pattern. The declaration creates a fresh binding for each iteration. The source expression is evaluated in the enclosing scope.

## Switch

The discriminant is evaluated once. Case expressions run in source order and use Jayess equality. A switch may have one `default`, selected only when no case matches. Each arm has its own lexical scope and finishes without falling through. A `continue` inside a switch targets its enclosing loop, if present. [Switch case expressions](switch-case-expressions.md)

Inside generators, a [case label can also suspend](generator-yield-case-labels.md).
