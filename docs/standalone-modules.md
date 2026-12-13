# Static modules in the standalone compiler

Use `transpileFile` or `compileFile` to resolve a project. Relative sources and installed Jayess npm packages share one dependency graph. The standalone compiler resolves default and named imports, namespace calls and reads, side-effect imports, and named and star re-exports.

```js
// counters.js
export var count = 40;

export function increment() {
  count = count + 1;
  return count;
}
```

```js
// main.js
import { increment, count } from "./counters.js";
import * as counters from "./counters.js";

function main() {
  increment();
  counters.increment();
  return count;
}
```

Module binding initializers run once before `main`. Dependencies initialize before importers. Sibling dependencies follow source order, including side-effect imports and re-exports. A named or namespace import reads the same binding slot each time. Assignment to a module `var` belongs to its defining module.

Explicit exports take priority over star exports. A star forwards named exports, and an explicit re-export can forward `default`. The linker reports duplicate explicit exports, ambiguous imports, and cycles with a source location. Functions use checked argument counts. An omitted trailing defaulted argument is allowed.

Run `node custom-test/standalone-modules/run.js` to compare source-only and native builds. The resulting executable prints `42` after checking initialization order and live imports. [Probe source](../custom-test/standalone-modules/src/main.js)
