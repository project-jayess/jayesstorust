# Suspending scene markup in generators

A generator can yield inside a scene attribute, child expression, or
component prop. Earlier interpolations run once, in source order. If a
component prop or nested child suspends, the generator retains the selected
callables and the earlier props and interpolations. The remaining expressions
run when execution resumes.

```jsx
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* label() {
  return <text>{(yield "label") ?? "A & B"}</text>;
}

function main() {
  const cursor = label();
  next(cursor);
  next(cursor);
  const result = completion(cursor, <text/>);
  if (result.value === null) { return 1; }
  print(result.value);
  return 42;
}
```

The first pull yields `"label"`. The next resumes the interpolation with
`null`, uses the fallback, and completes with `<text>A &amp; B</text>`.
The usual markup escaping and type rules apply. A markup expression can
[suspend multiple times](generator-expression-stages.md).

Run `node custom-test/generator-scene-markup/run.js` to compare
transpile-only and native output. The probe prints the generated XML and
saves an executable in its `dist/` directory.
