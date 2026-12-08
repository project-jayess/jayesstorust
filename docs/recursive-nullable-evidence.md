# Nullable recursive return evidence

A recursive function can return `null` at its base case and supply different
known fields on separate record return paths. The compiler groups partial
record evidence by fixed layout and combines compatible fields in each
group. A complete return supplies the type for its own layout. Other
known alternatives, including `null`, stay in the provisional result.

```js
function tally(depth, addScore) {
  if (depth === 0) { return null; }
  const previous = tally(depth - 1, !addScore);
  if (addScore) { return { score: 42, label: previous?.label }; }
  return { score: previous?.score, label: "ready" };
}

function main() {
  const result = tally(2, false);
  return result?.score ?? 0;
}
```

The first record path supplies the numeric type of `score`. The second
supplies the string type of `label`. The compiler replays the recursive
call with both fields and the null alternative, then checks that the
result stabilizes. Optional reads use the layout of the selected record.

Run `node custom-test/recursive-nullable-evidence/run.js` to compare
transpile-only output with the native build. The probe includes another
record layout and verifies that an optional computed key runs once for a
present record and is skipped for `null`. The native executable prints
`42` and is saved in `custom-test/recursive-nullable-evidence/dist/`.
