# Direct helpers in recursive return inference

A direct call to a Jayess function can provide provisional return evidence
while an argument depends on the recursive result. The compiler analyzes the
helper with the argument types it already knows and leaves the others
unresolved. A return path can still provide a complete record shape using
known arguments, literals, and expressions with a fixed result type.
When a field depends on an unresolved input, a separate return path can
supply the field's type.

[Null guards](recursive-guard-evidence.md) also help return inference read
fields from a nullable argument on the paths where the value is present.

In the [runnable probe](../custom-test/recursive-helper-evidence/src/main.js),
`build` passes a recursive callback to `decorate`. The helper's base case
returns a record from a known numeric argument and a string literal. That
record gives the compiler enough information to check the callback and the
field reads on its result. The normal argument checks and stable return
shape checks still apply.

Run `node custom-test/recursive-helper-evidence/run.js` to verify the
generated Rust in both modes and build the executable. It prints `42` and
exits with status `42`.
