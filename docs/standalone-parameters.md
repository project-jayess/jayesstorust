# Destructured standalone parameters

Named functions and arrows can bind array and record parameter patterns.
Each pattern consumes one argument. Parameter bindings are initialized in
source order, so a later default can read earlier bindings.

```js
function total({ base }, [bonus = base] = [], ...extras) {
  const [extra = 0] = extras;
  return base + bonus + extra;
}

const score = total({ base: 19 }, null, 4);
```

Omitted or null arguments activate a parameter default. Nested defaults
and rest bindings use the same rules as local destructuring. The compiler
checks the top-level pattern kind at a direct call when the argument type
is known. Calls through values validate the pattern when binding it.
[Standalone aggregate binding](standalone-aggregates.md)

Run `node custom-test/standalone-parameters/run.js` for native checks of
default evaluation order and escaping captures.
