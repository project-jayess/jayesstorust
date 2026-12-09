# Jayess programming language brief

Jayess is a native programming language with JavaScript-like syntax, lexical
scope, and automatic memory management at scope boundaries. The Node.js
compiler checks Jayess source and emits Rust. Cargo builds that Rust into a
native executable or shared library.

## A first program

Save this as `main.js`. It prints `Ada: 42` and exits with status `42`.

```js
import { print } from "jayess:console";

function makeTotal(start) {
  var total = start;
  return amount => {
    total = total + amount;
    return total;
  };
}

function main() {
  const user = { name: "Ada", active: false };
  const updated = { ...user, active: true };
  const [first, ...remaining] = [19, 23];
  const add = makeTotal(first);
  const score = add(remaining[0]);
  print(`${updated.name}: ${score}`);
  return score;
}
```

`main()` takes no parameters and returns a number used as the process exit
status. The returned closure keeps its mutable `total` alive after
`makeTotal` returns. Object spread makes a shallow copy, so `updated` has its
own fields and any nested shared values retain their identities.
[Entry point](docs/feature-matrix.md) · [Spread and ownership](docs/aggregate-spread.md)

## Build the program

Run this example as Node.js code from the directory containing `main.js`.
Use fresh output directories for each build.

```js
import { compileFile, transpileFile } from "jayesstorust";

const source = transpileFile("main.js", "temp/source");
console.log(source.entryPath);

const build = await compileFile("main.js", "temp/native");
console.log(build.executablePath);
```

`transpileFile()` resolves imports and writes a Cargo project without
invoking Cargo. `compileFile()` generates the project and builds it.
`transpile(source)` returns Rust source from a self-contained Jayess module
in memory. [Generated project and compiler API](docs/generated-project-layout.md)

## Language rules

- `var` declares a block-scoped mutable binding. `const` prevents rebinding.
  Supported fields of an object held by a `const` can still change.
- `null` is the missing value. Use `?.` for supported optional reads and calls,
  and `??` for a fallback when a value is null.
- Truthiness treats empty strings, arrays, objects, maps, and sets as falsey.
  Equality compares values of the same runtime kind. Aggregates and handles
  compare by identity. Numeric operators take numbers without coercion.
- The compiler infers types and checks calls, slot writes, and returns.
  Jayess supports functions, closures, template literals, destructuring,
  loops, non-fallthrough `switch`, and string exceptions. Use explicit
  collection helpers for growable arrays and dynamic keys.
- Ordinary locals can be dropped at scope exit. Returned, captured, and
  stored values remain alive for their required lifetime through Rust
  ownership and shared storage. Jayess uses scope-based cleanup without
  a garbage collector.

[Language design](Jayess.md) · [Supported syntax](docs/feature-matrix.md) ·
[Exceptions and cleanup](docs/exceptions.md)

## Modules and async tasks

The compiler resolves the closed module graph at transpile time. Use
relative imports for local source and package imports for supported Jayess
packages. Named imports let the compiler retain the reachable code and its
native dependencies. Jayess exposes I/O, timing, and other host facilities
through explicit `jayess:*` imports. [Module resolution](docs/module-resolution.md) ·
[Standard library](docs/standard-library-matrix.md)

In this example, `scores.js` exports a function that returns a typed task.
Ordinary async bodies run when their single-use task is consumed. The
synchronous entry point uses `waitSync` to collect the batch in input order.
[Async functions](docs/async-await.md) ·
[Task batches](docs/async-batch.md)

```js
// scores.js
import { sleep } from "jayess:async";

export async function delayedScore(value) {
  await sleep(0);
  return value;
}
```

```js
// main.js
import { delayedScore } from "./scores.js";
import { all, waitSync } from "jayess:async";

function main() {
  const [left, right] = waitSync(all([delayedScore(19), delayedScore(23)]));
  return left + right;
}
```

## Generators

Calling a generator creates an iterator whose body advances on each pull.
`for...of` consumes its yielded values. Use `jayess:iterator` to step manually
and read a supported completion value. [Generators](docs/generator-yields.md) ·
[Iterator stepping](docs/iterator-next.md)

```js
function* points() {
  yield 19;
  yield 23;
}

function main() {
  var total = 0;
  for (const point of points()) {
    total = total + point;
  }
  return total;
}
```

## Native integration

Import native crate functions explicitly with `rust:crate-name` and declare
the crate dependency in the project's configuration. Native shared-library
exports use the supported C-compatible ABI. [Native interop](docs/native-interop.md)

For graphics, Skia renders into off-screen surfaces that can be written to
files or presented through `jayess:window`. XML scenes can be written as
JSX-style markup in Jayess. This example writes `tile.png` in the
executable's working directory. [Scene markup](docs/scene-markup.md) ·
[Rendering architecture](docs/gui-skia.md)

```jsx
import { renderScene, savePng } from "jayess:canvas";

function main() {
  const tile = renderScene(
    <scene width="80" height="48" background="#17213a">
      <rectangle x="8" y="8" width="64" height="32" fill="#35c9ac"/>
    </scene>
  );
  return savePng(tile, "tile.png") ? 0 : 1;
}
```

## Development direction

Build familiar language features when their evaluation order, type rules,
and ownership can be defined for native code. Prefer higher-level helpers
written in Jayess and focused Rust primitives for platform operations.
Verify language slices through source generation and native execution.
[Compiler architecture](docs/compiler-architecture.md)

Jayess supports single inheritance, cooperative local tasks, and typed
generator completions. Async timer callbacks can share the local scheduler
with other tasks. Async generators also use that scheduler for their
pulls. Runtime superclass reads can select bound methods and static
fields. String expressions can select member names at class definition.
[Derived instances](docs/class-instance-inheritance.md) ·
[Cooperative timer callbacks](docs/async-timer-cooperation.md) ·
[Async generators](docs/async-generators.md) ·
[Superclass member values](docs/class-super-values.md) ·
[Runtime-selected class keys](docs/unrestricted-class-keys.md)

[Implementation checklist](checklist.md#pending-work) · [Language non-goals](Jayess.md#language-non-goals)
