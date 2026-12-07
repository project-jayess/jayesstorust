# Spread in array and object literals

Use `...` inside a literal to copy the slots of a fixed array or the
fields of a fixed object into a new aggregate.

```js
const user = { name: "Victor", active: false };
const updated = { ...user, active: true };
const scores = [10, ...[20, 30]];
```

Literal entries run from left to right. Each spread operand runs once
and its contents are copied before the next entry runs. If an object
field appears more than once, the last entry supplies its value and
type. The new aggregate has its own identity. A nested object or array
keeps its identity when copied into it.

Array spread requires a fixed array. Object spread accepts fixed objects
with optional fields, including results of computed keys or object rest.
Only present fields are copied. A present `null` overwrites an earlier
value, and an absent field leaves it in place. If the resulting shape
can omit fields, their reads use the existing nullable record rules.
A nullable fixed aggregate can be spread after a null check narrows it
to its present shape.

[Spread in call arguments](call-spread.md) passes a fixed array's slots as
individual arguments.

Run `node custom-test/aggregate-spread/run.js` to compare transpile-only
output with a native build and run the generated executable. The probe
prints `42` and saves the executable under
`custom-test/aggregate-spread/dist/`.

Run `node custom-test/sparse-object-spread/run.js` to verify optional
fields, `null` overwrites, and shared nested values. The probe prints
`42` and saves its executable under `custom-test/sparse-object-spread/dist/`.
