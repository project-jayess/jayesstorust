# Mutable field analysis in the standalone compiler

The compiler tracks the identity of fixed records and class instances during
known calls from `main`. Aliases share field facts. A read captures the
field value at that point, so reading a method before evaluating its
arguments keeps the original method even if an argument replaces the field.

```js
class Score { points = 0; }

function update(score, value) { score.points = value; }
function ignore(score, value) {}

function replace(handlers) {
  handlers.edit = ignore;
  return 42;
}

function main() {
  const score = new Score();
  const handlers = { edit: update };
  const alias = handlers;
  handlers.edit(score, replace(alias));
  return score.points;
}
```

The first call uses `update` and stores `42`. If `replace` instead returns
a string, both build modes report a source diagnostic at the write in
`update`. A subsequent read of `handlers.edit` sees `ignore`.

The same analysis follows class fields through known method calls and
pending tasks through field reads. Branches keep facts they agree on.
Unknown calls and unsupported effects clear field facts, and concurrent
tasks use independent views of mutable storage. Reassigned bindings and
unresolved control flow use the generated runtime checks.

Shape signatures use a worklist for nested alternatives. The caller
walk uses a bounded return summary so recursive evidence can be checked
by the self-hosted compiler with its default native stack.

Run `node custom-test/standalone-field-flow/run.js` to compare Rust output
from both build modes and produce an executable that prints `42`.
