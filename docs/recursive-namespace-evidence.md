# Type inference from namespace imports

Jayess can use the known type of a namespace value export while
inferring a recursive result. The type comes from the exporting module's
binding. The generated program reads that live binding whenever it
evaluates the namespace property.

`defaults.js` exports a base record and an updateable label.

```js
export const seed = { score: 39, label: "seed" };
export var label = "first";

export function setLabel(value) {
  label = value;
}
```

`main.js` uses the label's string type while inferring the return record.

```js
import * as defaults from "./defaults.js";

function build(depth) {
  const next = () => depth === 0 ? defaults.seed : build(depth - 1);
  const previous = next();
  return { score: previous.score + 1, label: defaults.label };
}

function main() {
  defaults.setLabel("ready");
  const result = build(2);
  if (result.label !== "ready") { return 1; }
  return result.score;
}
```

Namespace value types can also supply evidence for callable defaults and
local assignments. A local binding that shadows the namespace supplies
its own member types.

[Imported callable values](recursive-imported-callables.md) can supply
their result signature while a recursive argument is unresolved.

Run `node custom-test/recursive-namespace-evidence/run.js` to compare
the Rust from both compiler modes. The executable in `dist/` checks
live reads and lexical shadowing, prints `42`, and exits with status `42`.
