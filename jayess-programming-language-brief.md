# Jayess programming language brief

Jayess is a native programming language with JavaScript-like syntax, lexical
scope, and automatic memory management at scope boundaries. The Node.js
compiler checks Jayess source and emits Rust. Cargo builds that Rust into a
native executable or shared library.

Jayess is designed to work out of the box. Write the operation, content, and
settings your app needs. The compiler handles type inference, dependency
resolution, and native code generation. Shared libraries and the runtime
handle common behavior.

Code blocks are Jayess unless labeled Node.js, browser JavaScript, Rust,
C, or a configuration file. Jayess source normally uses `.js`, `.mjs`,
or `.jayess`. Use `jayess:*` imports for standard modules and `rust:*`
imports for declared native crate functions.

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

## Build a Jayess project

Install `jayesstorust` in the project with `npm install jayesstorust`.
Use Node.js for the build script and install Cargo and a Rust toolchain
for a native build. Save this script as `build.mjs` beside `main.js`.
Use a new or empty output directory for each file API call.

```js
// build.mjs (Node.js)
import { compileFile, transpile, transpileFile } from "jayesstorust";

const rust = transpile("function main() { return 42; }", { filename: "example.js" });
const source = transpileFile("main.js", "temp/hello-rust");
const built = await compileFile("main.js", "temp/hello-native");
console.log(rust.slice(0, 80));
console.log(source.manifestPath, built.executablePath);
```

Run `node build.mjs`. Launch the printed executable path. The first
program's exit status of `42` is intentional. For Rust-only output, use
`transpileFile()` by itself.

| API | What it does |
| --- | --- |
| `transpile(source, options?)` | Returns Rust text for a self-contained module. Use `filename` for diagnostics. Explicit `dirs` or `packageJson` options can add partial-class discovery. |
| `transpileFile(entry, output, options?)` | Resolves source, package, and native imports and writes a Cargo project without invoking Cargo. Returns `manifestPath` and `entryPath`, plus `headerPath` for an ABI library. |
| `compileFile(entry, output, options?)` | Generates the project and runs Cargo. Returns an `executablePath` or `libraryPath`, and any `bundlePath`, `desktopPath`, or `iconPath`. It is asynchronous in Node.js and synchronous when imported into Jayess. |

Build a generated project separately with
`cargo build --manifest-path temp/hello-rust/Cargo.toml`. Keep the generated
manifest, Rust source files, and staged assets together. For a native app that
packages CEF, use `compileFile()` to assemble its platform-specific launch
artifact. Use the file APIs whenever the source imports other files, needs a
Cargo dependency, or packs assets from disk.

To rebuild and restart an app on source changes, run
`node node_modules/jayesstorust/scripts/dev.js main.js .` from your project.
The first argument is the entry file and the second is the project directory.
Press Ctrl+C to stop the watcher.

### Package settings and standalone compilation

The nearest `package.json` above the entry file supplies settings. Its paths
resolve from the manifest. Pass `{ packageJson: "./apps/viewer/package.json" }`
to select a manifest. Options such as `dirs`, `console`, and
`versionedArtifacts` can override its settings. The default build settings
also work without a manifest.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "dirs": ["src", "lib"],
    "console": false,
    "icon": "assets/viewer.png",
    "versionedArtifacts": true
  }
}
```

| Setting | Example and effect |
| --- | --- |
| `filename`, `packageJson` | `{ filename: "viewer.js", packageJson: "apps/viewer/package.json" }` sets the diagnostic label and selects settings. The real source path locates its imports. |
| `dirs` | `["src", "lib"]` recursively discovers `.js` partial-class declarations. |
| `console`, `icon` | `{ console: false }` hides the Windows console. `"icon": "assets/viewer.png"` embeds a Windows icon or creates desktop icon resources and a launcher or bundle on Linux or macOS. |
| `versionedArtifacts` | A package version of `1.2.3` yields `jayess_program-1.2.3.exe` on Windows by default. Set the option to `false` for the original artifact name. |
| `projectKind`, `catchExportErrors` | `{ projectKind: "shared-library", catchExportErrors: true }` generates a C ABI library and checked status records for exported functions. |
| `cargoManifest`, `rustCrates` | `{ cargoManifest: "./Cargo.toml" }` selects the native dependency manifest. Use `rustCrates` for explicit crate declarations and signatures. |

A compiled Jayess application can import the same three functions through
the npm package's `jayess` export condition. Use a synchronous call in Jayess
to compile with the installed Cargo toolchain. Rust generation runs in the
same native process. This consumer builds a separate input named `example.js`
in its working directory. Use the first program as that input.

```js
import { compileFile, transpileFile } from "jayesstorust";
import { print } from "jayess:console";

function main() {
  const source = transpileFile("example.js", "temp/example-rust");
  const app = compileFile("example.js", "temp/example-native");
  print(source.entryPath);
  print(app.executablePath ?? "");
  return 0;
}
```

## Values, bindings, and control flow

Examples in the feature tables are independent fragments. Put statements
inside `main()` when trying them on their own. Add a numeric `return 0;` to
successful executable examples that do not already return a number.

An ordinary number uses the IEEE 754 double-precision format, including
its exact-integer range. Jayess strings hold UTF-8 text. Use
`jayess:bytes` for arbitrary byte sequences and `jayess:number` for
explicit numeric parsing.

| Feature | Syntax and behavior |
| --- | --- |
| Literals and comments | `const amount = 42.5; const active = true; const missing = null; const name = "Ada";`. Use `// note` or `/* note */`. Ordinary numbers are Rust `f64` and `null` is the sole missing-value sentinel. |
| Templates and text | `` const label = `Ada: ${6 * 7}`; ``. Interpolations evaluate in order. Use `jayess:string` for text operations and `jayess:regex` for compiled patterns. |
| Arithmetic and comparison | `const area = 2 ** 3 * 4; const larger = area >= 32; const same = larger === true;`. Use `+ - * / % **` with numbers and `!` for truthiness. Exponentiation groups right to left. `==` and `===` compare the same runtime kind, and aggregates and handles compare by identity. |
| Truthiness and selection | `const count = [] ? 1 : 0;`. Null, false, zero, and empty strings, arrays, objects, maps, and sets are falsey. `&&` and `\|\|` return the selected operand. `const fallback = null ?? 42;` uses the default only for null. Use `isFinite()` from `jayess:number` when non-finite numbers matter. |
| Mutable and immutable bindings | `var total = 19; { const step = 23; total = total + step; }`. Both forms are initialized and block-scoped. `const` prevents rebinding and still permits supported writes through a shared value. Nested blocks can shadow a name. |
| Mixed values and refinement | `function pick(ready) { return ready ? { score: 42 } : null; }`. In the caller, `const item = pick(true); if (item !== null) { return item.score; }` narrows the nullable result. Use built-in guards like `isArray(value)`, `isBytes(value)`, and `isFinite(value)` to refine mixed values. |
| Fixed arrays and records | `const scores = [19, "pending"]; const user = { name: "Ada", active: false }; user.active = true;`. Array slots and object fields have inferred types. Use numeric or string selectors for computed reads and compatible writes. |
| Shorthand and computed keys | `const name = "Ada"; const user = { name, [active ? "score" : "pending"]: 42 };`. Computed literal keys use a finite choice of string literals. Use `jayess:object` for arbitrary runtime keys. |
| Optional reads and calls | `const score = user?.[key] ?? 0; const answer = callback?.(score);`. `user?.score`, optional indexing, and optional calls skip keys and arguments for null receivers. Repeat `?.` at nullable steps. |
| Spread and patterns | `const [first, ...remaining] = [10, 20, 30]; const { active, ...profile } = user; const updated = { ...user, active: true };`. Bindings support nested patterns, aliases, defaults, and array holes. Spread copies slots and fields while retaining identities of shared contents. |
| Destructuring assignment | `var first = 0; var last = 0; [first, last] = [19, 23];`. Write to existing mutable bindings or compatible fields and indexed targets. Object assignment patterns use parentheses. |
| Branches and loops | `if (total > 40) { return total; } else { return 0; }`. Use `while (ready) { ... }`, `do { ... } while (ready);`, or `for (var i = 0; i < 5; i++) { ... }`. `i++` and `i--` are numeric update statements. |
| Iteration | `for (const row of rows) { if (row === null) { continue; } }`. Use `for (const key in record)` to visit keys and `for (const value of source)` to visit values. Loop bindings are fresh each iteration. Use braces for portable loop bodies. |
| Labeled transfers | `outer: while (ready) { if (finished) { break outer; } yield 42; }` targets a labeled loop in a generator. Labels on ordinary blocks and loops are available through the standalone compiler. |
| Switch | `switch (score) { case limit + 1: { return 42; } default: { return 0; } }`. Cases are evaluated in order, compare by Jayess equality, and finish without falling through. |
| Exceptions and cleanup | `try { throw "missing"; } catch (reason) { print(reason); } finally { closeResource(); }`. `catch { ... }` also works. Typed throws can carry a record or array. `finally` runs for returns, throws, breaks, and continues, and can replace the pending result. |
| Scope-based ownership | `const add = makeTotal(19); return add(23);`. Ordinary locals can be released at scope exit. Returns, stored values, and closures keep their required state alive. Use identity-aware aggregates and explicit mutable collections. |

Fixed arrays have a type for each slot. A read with a computed index can
return any matching slot type or null. A field read like `item.score`
requires the field in each possible shape. A computed or optional read
can return null for an absent field. A write must fit the selected slot.
For growth and arbitrary runtime keys, convert values with
`jayess:array.mutable` or `jayess:object.mutable` and use those modules'
mutation helpers.

Use `var` for mutable bindings, `null` for missing values, and static imports
for dependencies. Use `jayess:*` for host facilities in Jayess source. Keep
`node:*` imports in Node.js build scripts, and use browser JavaScript in
the pages served by WebGUI.

## Functions, classes, and modules

| Feature | Syntax and behavior |
| --- | --- |
| Named calls and defaults | `function add({ score }, bonus = score, ...extra) { return score + bonus + (extra[0] ?? 0); }`. Call `add({ score: 20 }, null, 2)`. Direct functions specialize to each inferred argument shape. Omitted arguments supply null and defaults evaluate in parameter order. |
| Arrow and function values | `const add = ({ position: [x, y] }) => x + y; const score = add({ position: [19, 23] });`. Named functions and anonymous functions can also be stored or passed as values. Contextual callbacks infer their parameter types from the receiving API. |
| Rest and call spread | `const args = [19, 23]; const sum = addPair(...args);`. Use `function sum(base = 0, ...items) { ... }` for a variadic function value and bind typed callbacks with compatible defaults and patterns. |
| Return types and recursion | `function find(depth) { return depth > 0 ? find(depth - 1) : { score: 42 }; }`. Return types may vary across paths. Bare return and implicit completion yield null. Recursive calls need stable argument shapes and sufficient evidence for result types. |
| Captures and callbacks | `var count = 0; const increment = () => { count = count + 1; return count; };`. Closures share live mutable captures and can escape. Typed synchronous callback APIs can propagate Jayess throws. |
| Instance classes | `class Score { total = 0; constructor(start = 19) { this.total = start; } add(points) { this.total = this.total + points; return this.total; } }`. `new Score()` initializes fields then runs the constructor. Aliases share instance state. |
| Private and static members | `class Store { #value = 19; #read() { return this.#value; } static #count = 0; static { this.#count = 1; } read() { return this.#read(); } }`. Private names are class-scoped. Static fields and blocks initialize in order and can call methods. |
| Computed and bound methods | `class Samples { ["score"]() { return 42; } } const samples = new Samples(); const read = samples.score;`. Computed string keys evaluate at class definition. An extracted public method retains its receiver. |
| Inheritance and super | `class Child extends Base { constructor(value) { super(value); } score() { return super.score() + 23; } }`. One instance holds base and derived fields. Instance and static lookup can select `super.name` or `super[key]`, including supported bound values. |
| Async and generator methods | `class Source { *points() { yield 19; } async score() { return 42; } async *read() { yield await this.score(); } }`. Methods can suspend while keeping their selected receiver. These method forms also accept `static`. |
| Module imports and exports | `import { score as readScore } from "./scores.js";`. Other forms include `import scores from "./scores.js";`, `import * as scores from "./scores.js";`, and `import "./setup.js";`. Use declarations, named aliases, default exports, and re-exports such as `export * from "./scores.js";`. |
| Initialization and live values | `export var count = 0; export function add() { count = count + 1; }`. Imports read live bindings. Dependencies initialize before their importer, once per native thread. A module can use `const ready = await load();` to initialize before its importers run. |
| npm source packages | `import { score } from "@example/scoring";` resolves a Jayess package via `node_modules`. Supported `exports` include conditions, subpath patterns, and fallbacks. Use the `jayess` condition to select compatible source. Named imports enable reachability-based emission where safe. |

Declare functions and classes at module scope when you want to export
them. Use a class instance binding before calling or extracting a method,
as in `const score = new Score(); const read = score.read;`. An explicit
derived constructor starts with `super(...)`. Static fields initialize
once per module initialization and instance fields initialize for each
`new`. Use a matching typed call or a parameter default when the compiler
needs evidence for an arrow's argument type.

A library can publish only its source and expose different entry points
for Jayess and Node.js using ordinary npm metadata. Place the `jayess`
condition before `default`. Packages can also use a top-level `jayess`
string as their source entry.

```json
{
  "name": "@example/scoring",
  "files": ["src/"],
  "exports": {
    ".": { "jayess": "./src/score.js", "default": "./src/node.mjs" },
    "./features/*": "./src/features/*.js"
  }
}
```

### Partial classes

Jayess merges declarations of `partial(class Name { ... });` into one
class. One module owns the class and can export it. Further parts can
stay private to the project and can share `#private` members with the
owning part. For different directories, set `jayess.dirs` as in the
build settings example and use a file API.

```js
// src/score.js
export partial(class Score {
  #points = 19;
});

// lib/rules/add.js
partial(class Score {
  total() { return this.#points + 23; }
});

// src/main.js
import { Score } from "./score.js";
function main() {
  const score = new Score();
  return score.total();
}
```

Save the three labeled pieces as separate files. The executable exits
with status `42`. Put this `package.json` at the root and build
`src/main.js` with `compileFile()`.

```json
{
  "jayess": { "dirs": ["src", "lib"] }
}
```

Parts in the owning module come first. Other parts follow the configured
directory order and sorted traversal. Discovered parts contribute members.
Their surrounding module code runs through ordinary imports. The merged
class has one constructor and one base class.

## Tasks, iterators, and threads

Ordinary `async` calls create typed single-use tasks. The body runs when
the task is consumed. Use `await` inside an async function or module
initializer and `waitSync` from a synchronous entry point.
An async arrow can return a value with `const later = async value => value + 1;`.
In this example the entry point waits for both tasks and exits with `42`.

```js
import { all, sleep, waitSync } from "jayess:async";

async function delayedScore(value) {
  await sleep(1);
  return value;
}

function main() {
  const [left, right] = waitSync(all([delayedScore(19), delayedScore(23)]));
  return left + right;
}
```

| Feature | Example and behavior |
| --- | --- |
| Task recovery and cleanup | `const task = catchError(rejected("unavailable"), reason => 42);`. Use `resolved`, `finallyDo(task, cleanup)`, and `retry(() => read(), 3)` for ready values, settlement cleanup, and retries. Await catches typed rejection values. |
| Batches and selection | `waitSync(allSettled([resolved(42), rejected("offline")]))` collects ordered status records. `allSettledConcurrent` interleaves supported work on the local scheduler. `race` selects the first settlement and `any` selects the first success. |
| Cancellation and deadlines | `const token = createCancellationToken(); const task = timeoutWithCancellation(sleep(50), 100, token); cancel(token, "stop");`. Timing and cancellation helpers share native cancellation tokens. Consume the task with `await` or `waitSync` and catch rejection. |
| Timers | `const handle = setTimeout(value => value + 1, 10, [41]); return waitSync(handle.done) ?? 0;`. Use `setInterval` for repeating callbacks, `clearTimeout` or `clearInterval` to cancel, and `runNext` or the applicable scheduler to dispatch. |
| Native workers | `function add(left, right) { return left + right; }` plus `const job = thread.spawn(add, [19, 23]); return thread.join(job);`. Pass a named function and a fixed argument array. Transferable values cross by value. `joinResult` exposes a typed outcome and `jayess:async.spawn` runs a named async worker. |
| Communication and worker batches | `const inbox = channel.create({ score: 0 }); channel.send(inbox, { score: 42 });`. Receive with `receive`, `receiveBlocking`, or `receiveWithin`. `workqueue.runAll([{ callback: add, args: [19, 23] }])` starts a typed batch for `joinAll`. |
| Generator cursors | `function* scores() { yield 19; yield 23; return "done"; }`. Advance a cursor with `for (const value of scores())` or `next(cursor)`. Use `completion(cursor)` after exhaustion and `completion(cursor, { score: 0 })` for a supported shaped return. |
| Generator input and delegation | `const extra = receive(yield 19, 0) ?? 0; yield 19 + extra;` takes a typed input from `next(cursor, 23)` after the initial pull. `yield* scores();` delegates pulls. Use `const summary = yield* scores();` to consume the delegate's completion. |
| Suspension inside expressions | In a generator, `const row = { score: 19 + (receive(yield 0, 0) ?? 23) };` retains prior operands. Supported calls, literals, assignment targets, bindings, short-circuit branches, loop headers, and switch labels can suspend. Cleanup can itself yield before an exit resumes. |
| Async generators | `async function* scores() { yield await delay(42, 1); return "done"; }`. Use `for await (const score of scores())` inside an async function, or consume a task from `next(cursor)`. Completion uses the same cursor API. |
| Iterator adapters | `const first = take(range(10, 20, 1), 3);` uses `jayess:iter` to collect three values into a sequence. Use `map`, `filter`, `reduce`, `find`, `some`, `every`, `forEach`, and `chain` with supported cursors. |

`all` and `allSettled` consume handles in input order. `all` stops at the
first failure. `allSettled` returns `{ status, value, reason }` for each
input. A `"fulfilled"` record contains the result, and a `"rejected"`
record contains the thrown value. `allSettledConcurrent` can advance
other local tasks while a task awaits. Use a named native worker for
work that needs a separate thread. Channels and cancellation tokens can
share native state across workers.

### A resumable generator

The second pull supplies `23` as input and yields `42`. The final pull
completes the generator, and `completion()` reads its return value.
`next()` returns `{ done, value }`. A yielded null has `done: false`.
The exhausted pull has `done: true` and a null value. Use the completion
record to retrieve the generator's return separately.

```js
import { completion, next, receive } from "jayess:iterator";

function* scores() {
  const extra = receive(yield 19, 0);
  yield 19 + (extra ?? 0);
  return "done";
}

function main() {
  const cursor = scores();
  next(cursor);
  const second = next(cursor, 23);
  next(cursor);
  return completion(cursor).value === "done" ? second.value ?? 0 : 0;
}
```

## JSX markup and native interop

JSX creates XML-backed markup. Lowercase tags form elements and uppercase
tags call a Jayess function with a props record. Paired components receive
`children`. Scalar attributes and text are escaped, null contributes empty
text, and arrays or other supported markup sequences preserve order.
Use `jayess:xml` to identify, parse, or format markup.

```jsx
import { print } from "jayess:console";

function Panel({ title, children }) {
  return <section title={title}>{children}</section>;
}

function main() {
  const rows = [<item>Open</item>, <item>{"A & B"}</item>];
  print(<Panel title="Tasks">{rows}</Panel>);
  return 0;
}
```

### Import Rust functions

Use a named `rust:` import and declare its Cargo dependency. This example
uses `jayess.rustCrates` in the app's `package.json` to declare a local crate
and its signature. For signature discovery from an existing Rust project,
put the dependency in its `Cargo.toml` and let Jayess discover that
manifest or pass `{ cargoManifest: "./Cargo.toml" }`. Registry source-only
generation uses cached sources and exact or locked versions.

Save the next blocks as the app's `package.json`, `native/Cargo.toml`,
`native/src/lib.rs`, and `main.js`. The generated app exits with status
`42`.

```json
{
  "jayess": {
    "rustCrates": {
      "score-math": {
        "path": "./native",
        "signatures": {
          "multiply": { "parameters": ["i16", "i16"], "result": "i16" }
        }
      }
    }
  }
}
```

```toml
# native/Cargo.toml
[package]
name = "score-math"
version = "0.1.0"
edition = "2021"
```

```rust
// native/src/lib.rs
pub fn multiply(left: i16, right: i16) -> i16 {
    left * right
}
```

```js
// main.js
import { multiply } from "rust:score-math";

function main() {
  return multiply(6, 7);
}
```

The wrapper checks types at the boundary. These examples show the
Jayess-side value supplied to an imported Rust signature. For a
borrowing signature, the wrapper keeps any temporary input alive for
the call and converts supported returned views to Jayess-owned values.

| Rust feature | Example Jayess value or operation |
| --- | --- |
| Scalars and checked numbers | `multiply(6, 7)` works with `i16` as above. Pass `"é"` for `char` and `true` for `bool`. `f32` rounds to the native float width. Integer conversions check fractions and ranges. `()` maps to `null`. |
| Text and paths | Pass `"notes.txt"` for `&str`, `String`, `&Path` or `PathBuf`. Supported `OsStr`, `OsString`, `CStr`, and `CString` signatures also use string values and apply the signature's validation. |
| Option presence | Pass `null` for `None` and `42` for `Some(42)` in `Option<i16>`. With `Option<Option<i16>>`, `[null]` represents `Some(None)` and `[42]` represents `Some(Some(42))`. |
| Fallible calls and payload variants | `check({ ok: [42], err: null })` passes a `Result` argument. A returned `Err` becomes a catchable string. `[42]` represents `Poll::Ready(42)`. `{ breakValue: [42], continueValue: null }` represents `ControlFlow::Break(42)`. |
| Bytes and mutable borrows | `const data = fromArray([1, 2, 3]); update(data);` can pass data to `&mut [u8]` or `&mut Vec<u8>`. Aliases see in-place changes. Owned vectors and returned slices get byte copies. |
| Tuples, arrays, and sequences | Pass `[19, "Ada"]` for a matching Rust tuple, `[19, 23]` for `[i16; 2]`, and `[[19], [23, 24]]` for `Vec<Vec<i16>>`. Vectors and slices of supported elements return iterable sequences. |
| Maps, sets, heaps, and queues | `score({ Ada: 42 })` can build a `BTreeMap<String, i16>`. Typed map keys and values can use pairs such as `[[1, "Ada"]]`. A list `[19, 19, 23]` supplied as a set deduplicates under Rust's rules. |
| Owned, shared, and copy-on-write wrappers | Pass `"Ada"` or `[19, 23]` to a compatible `Box`, `Rc`, `Arc`, or `Cow` signature. The compiler builds or borrows native storage and converts returned contents. Nonzero numeric wrappers validate the input. |
| Rust pins | An imported `fn total(input: Pin<&[i16]>) -> i16` takes `total([19, 23])`. `Pin<Box<T>>`, `Pin<Rc<T>>`, and `Pin<Arc<T>>` use the compatible Jayess value shape. Returned contents are read through shared references. |
| Cells, lock guards, and aliases | A compatible `Cell<i16>` takes `42`, and supported locks or once-cells wrap inferred values through the signature. Use `null` for an empty supported once-cell. The bridge resolves supported Rust aliases, re-exports and standard names. |
| Native iterators and callbacks | `for (const value of makeRange()) { total = total + value; }` consumes a supported Rust iterator. Rust iterator inputs can accept cursors in supported signatures. Pass an inferred callable such as `value => value + 1` to a compatible Rust callback. |

### Export a C ABI library

Export a named Jayess function and build with `projectKind: "shared-library"`.
Use the generated `jayess.h` with the library path returned by `compileFile()`.
The header defines scalar types, nullable values, fixed aggregates, sequences,
dictionaries, byte and string buffers, and tagged layouts for supported
unions. For example, `export function pair(value) { return [value, true]; }`
returns a generated positional C struct.

```js
// src/score.js
export function score(base, bonus = 2) {
  return base + bonus;
}
```

```js
// build.mjs (Node.js)
import { compileFile } from "jayesstorust";

const library = await compileFile("src/score.js", "temp/score-library", {
  projectKind: "shared-library",
  catchExportErrors: true,
  exportParameters: { score: ["number", "number?"] },
  exportReturns: { score: "i16" },
});
console.log(library.headerPath, library.libraryPath);
```

Export descriptors can specify `"boolean"`, `"number?"`, `"i16"`, nested records
like `{ enabled: "boolean" }`, or tuples like `["number", "boolean"]`.
Checked exports provide a status record with `ok` and a value or error.
Use `jayess_free_status_<export>` once per status and the release functions
declared in the header for owned buffers and compound results.

This C program uses the header and generated library. Build the host for
the same target and make the library available to its loader. A zero
`present` flag supplies a null argument, so `score` applies its default.

```c
#include "jayess.h"
#include <stdio.h>

int main(void) {
    struct JayessOptionalNumber omitted = {0, 0.0};
    struct JayessStatus_score result = score(40, omitted);
    int success = result.ok && result.value == 42;
    if (success) {
        printf("%d\n", (int)result.value);
    }
    jayess_free_status_score(result);
    return success ? 0 : 1;
}
```

Borrow inputs for the duration of the call. Read status and owned result
fields before releasing them. For a failing checked call, `error.data`
and `error.length` describe the error bytes, which are released with
the status.

## Standard library examples

Each row is an independent recipe. Import the module in the first column
as `api` and put its example in a function. For examples using `bytes`, add
`import * as bytes from "jayess:bytes";`. When needed, add
`import { print } from "jayess:console";` or
`import { waitSync } from "jayess:async";`. Supply the named input files
before running file-based recipes. Use a file compiler API for native
dependencies or packaged assets.

```js
import * as api from "jayess:math";
import { print } from "jayess:console";

function main() {
  print(api.sqrt(1764));
  return 0;
}
```

### Values, text, and collections

| Module | Features | Example |
| --- | --- | --- |
| `jayess:console` | Standard output and error, line and full-input reads, prompts | `api.print("ready"); api.error("details");` |
| `jayess:string` | Unicode slicing, literal search and replacement, splitting, trimming, padding, repetition, ASCII case conversion | `api.trim("  Ada  "); api.split("a,b", ",");` |
| `jayess:number` | Strict decimal parsing, integer and finite-number predicates | `const limit = api.parseInt("42") ?? 0;` |
| `jayess:math` | Rounding, trigonometry, powers, square root, min and max | `api.max(6, 7, 42); api.sqrt(1764);` |
| `jayess:array` | Shared resizable arrays, snapshots, searching, slicing, concat and reverse, callback traversal, sorting, joining and type guards | `const scores = api.mutable([19]); api.push(scores, 23); api.snapshot(scores);` |
| `jayess:object` | Ordered keys, entries and values, dynamic lookup, mutation, and bulk construction | `const scores = api.mutable({ Ada: 19 }); api.set(scores, "Lin", 23); api.entries(scores);` |
| `jayess:collections/map` | Mutable key/value maps, heterogeneous supported keys, stable iteration, bulk updates and deletion | `const map = api.create(); api.set(map, "Ada", 42); api.get(map, "Ada");` |
| `jayess:collections/set` | Mutable sets, identity-aware keys, snapshots, union, intersection and difference | `const set = api.fromValues([19, 23, 23]); api.size(set);` |
| `jayess:bytes` | Shared raw bytes, UTF-8 and array conversions, slices, filling, concatenation and comparison | `const data = api.fromArray([65, 66]); api.set(data, 1, 67); api.toUtf8(data);` |
| `jayess:buffer` | Zero-filled allocation, checked range reads and writes, shared byte conversion | `const buffer = api.create(4); api.write(buffer, 0, bytes.fromArray([65])); api.toBytes(buffer);` |
| `jayess:encoding` | Hex, Base64, ASCII, UTF-16LE and URI encoding and decoding | `api.base64Encode(bytes.fromUtf8("Jayess"));` |
| `jayess:json` | Parsed dynamic JSON, kind and typed accessors, keys and items, validation and compact or pretty output | `const data = api.parse("{\"score\":42}"); const field = api.get(data, "score"); const score = field === null ? 0 : (api.asNumber(field) ?? 0);` |
| `jayess:log` | Leveled logging and JSON log entries | `api.info("ready");` |
| `jayess:regex` | Pattern creation, matching and captures, split, find all, and replace | `const letters = api.create("^[A-Za-z]+$"); api.test(letters, "Ada");` |
| `jayess:html` | HTML text and attribute escaping, tags, fragments and sanitization of a supported subset | `api.escapeText("A & B");` |
| `jayess:xml` | Parse and serialize mixed-content XML and recognize markup values | `api.stringify(api.parse("<score>42</score>"));` |
| `jayess:uuid` | Generate UUID v4 values and validate their spelling | `const id = api.v4(); api.isUuid(id);` |
| `jayess:validate` | Schemas for scalars, arrays, objects, optional and nullable values, enums and strict configuration | `api.validate(api.config({ port: api.number() }), { port: 3000 });` |

For example, `array.snapshot(array.mutable([19, 23]))` produces a read-only
sequence. Maps and sets accept supported typed dictionaries, sequences,
and markup values. For container values, use the matching type guard
before reading fields. `object.isDictionary(value, object.mutable({ sample: 0 }))`
narrows a numeric dictionary from a collection. Shared mutable values retain
their identity, and stored captures are checked for ownership cycles.

`json.get(value, key)` returns Jayess null for an absent field. A present
JSON null keeps its own JSON value and has `json.kind(field) === "null"`.
Guard an optional field before using `asString`, `asNumber`, or
`asBoolean`. These accessors themselves return null for the wrong JSON
kind. For maps and dynamic objects, use `has(handle, key)` to distinguish
a missing key from a stored null.

### Configuration, storage, and formats

| Module | Features | Example |
| --- | --- | --- |
| `jayess:archive` | Tar creation and extraction, file I/O, directory packaging with sync and task calls | `api.createTarFromDirectorySync("assets");` |
| `jayess:compress` | Stored DEFLATE and gzip helpers for byte buffers | `api.gunzip(api.gzip(bytes.fromUtf8("Jayess")));` |
| `jayess:config` | Load JSON, TOML, INI and dotenv files, merge overlays, and access keys | `const settings = api.loadJsonSync("settings.json"); api.get(settings, "port", 3000);` |
| `jayess:csv` | Parse and write rows with quoting and escaping | `api.parse("name,score\nAda,42\n");` |
| `jayess:dotenv` | Read and write string-valued dotenv objects | `api.parse("PORT=3000\n");` |
| `jayess:form` | Parse, serialize, and edit URL-encoded form fields | `api.field(api.parseUrlEncoded("name=Ada"), "name");` |
| `jayess:ini` | Parse and serialize sections with typed lookup | `api.parse("[server]\nport=3000");` |
| `jayess:kv` | File-backed JSON key/value storage with sync and task operations | `const store = api.open("temp/settings"); api.setSync(store, "port", 3000);` |
| `jayess:markdown` | Tokenize Markdown and render HTML, including a sanitized output subset | `api.toSafeHtml("# Welcome");` |
| `jayess:mime` | MIME and extension lookup, text detection and charset extraction | `api.lookup("style.css"); api.isText("text/css");` |
| `jayess:toml` | Parse and serialize TOML through dynamic JSON values | `api.parse("port = 3000");` |
| `jayess:yaml` | Parse and serialize supported configuration mappings and sequences | `api.parse("port: 3000");` |

### Files, tools, and the host

| Module | Features | Example |
| --- | --- | --- |
| `jayess:fs` | Text, bytes, JSON, append, exclusive creation, metadata, links, real paths, temporary entries, traversal, copies and removal. Task forms also exist. | `api.writeTextSync("temp/notes.txt", "ready"); api.readTextSync("temp/notes.txt");` |
| `jayess:fs/background` | Filesystem tasks that start on native workers | `const text = waitSync(api.readText("notes.txt"));` |
| `jayess:glob` | Relative path matching and recursive glob results | `api.matches("src/main.js", "**/*.js");` |
| `jayess:watch` | Poll a file or directory and close the watch handle | `const watcher = api.watch("notes.txt"); api.poll(watcher); api.close(watcher);` |
| `jayess:path` | Platform-aware joining, normalization, absolute and relative paths, path parsing and formatting | `api.join("assets", "theme.css"); api.extname("theme.css");` |
| `jayess:os` | Platform, architecture, home and temp directories, hostname and newline | `api.platform(); api.arch();` |
| `jayess:process` | Arguments, working directory, environment inspection and immediate exit | `const port = api.getEnv("PORT") ?? "3000";` |
| `jayess:system` | Process arguments, current directory, environment and deferred exit status | `api.args(); api.exitCode(0);` |
| `jayess:cli` | Parse arguments, flags, options and positional values | `const args = api.parseArgv(); api.option(args, "format", "text");` |
| `jayess:terminal` | ANSI styling and stripping, cursor movement, clearing and terminal dimensions | `api.stripAnsi("\u001b[32mready\u001b[0m");` |
| `jayess:subprocess` | Sync and task execution, text, bytes or parsed JSON output, native pipelines, child handles, cancellation and timeouts | `const result = api.runSync("rustc", ["--version"]); print(result.stdout);` |
| `jayess:stream` | File and subprocess streams, chunks, byte/text and line reads, bounded collection, piping, tee and cancellation | `const reader = api.openReadSync("notes.txt"); api.readAllTextSync(reader); api.closeSync(reader);` |
| `jayess:assert` | Truthiness, exact-kind equality, failure and catchable exception checks | `api.equal(6 * 7, 42);` |
| `jayess:test` | Native test case registration, assertion helpers and a task-based summary | `const result = waitSync(api.run([api.test("math", () => { api.assertEqual(6 * 7, 42); })]));` |

Filesystem functions ending in `Sync` return their values directly.
In `jayess:fs`, the corresponding task starts work when consumed.
`jayess:fs/background` starts the operation on a worker and returns a task
for its result. Use `writeNewTextSync` for exclusive file creation,
`statSync` to follow a link, `lstatSync` to inspect a link itself, and
`realPathSync` for a resolved path.

Streams read at a shared cursor. Open them explicitly and close them in
`finally`. `collectTextSync(reader, maxBytes)` decodes the remaining UTF-8
and throws if it exceeds the specified size. Use `chunks` or `readChunk`
to process data incrementally.

```js
import { print } from "jayess:console";
import { createDirectoriesSync, writeTextSync } from "jayess:fs";
import { closeSync, collectTextSync, openReadSync } from "jayess:stream";

function main() {
  createDirectoriesSync("temp");
  writeTextSync("temp/message.txt", "ready");
  const reader = openReadSync("temp/message.txt");
  try {
    print(collectTextSync(reader, 1024));
  } finally {
    closeSync(reader);
  }
  return 0;
}
```

Pass subprocess arguments as a string array. For `runSync`, the result has
`stdout`, `stderr`, and `exitCode`. Pass options such as `cwd`, `env`,
`stdin`, or `timeoutMillis` in a record. Use `requireSuccess(result)` to
turn a failed exit into a catchable exception. `spawn` returns a shared
handle that `join` consumes, and `stdout(handle)` or `stderr(handle)`
opens a reader for streamed output.

### Scheduling, iteration, and events

For worker recipes, declare `function addPair(a, b) { return a + b; }` at
module scope. For the cursor recipe, declare `function* points() { yield 42; }`.
The closed program can infer the signatures of these named functions.

| Module | Features | Example |
| --- | --- | --- |
| `jayess:async` | Task creation and waiting, recovery, scheduling, native async workers, batches, selection, cancellation and deadlines | `const answer = waitSync(api.timeout(api.delay(42, 1), 1000));` |
| `jayess:channel` | Typed, sharable native channels, nonblocking or bounded receive, closure | `const mailbox = api.create(0); api.send(mailbox, 42); api.receive(mailbox);` |
| `jayess:date` | UTC dates, Unix milliseconds, ISO strings, calendar dates, time zones, and clock offsets | `const today = api.calendarDate(api.now(), "Pacific/Auckland"); api.shiftCalendarDate(today.iso, { days: 7 });` |
| `jayess:events` | Named synchronous events with payload shapes, persistent and one-shot listeners, removal by callback identity | `const events = api.create(0); api.once(events, "score", value => { print(value); }); api.emit(events, "score", 42);` |
| `jayess:iter` | Range, lazy and eager iterator adapters, predicates and collection | `api.take(api.range(0, 10, 1), 3);` |
| `jayess:iterator` | Cursor pulls, sent values and typed generator completion | `const cursor = points(); api.next(cursor); api.next(cursor); api.completion(cursor);` |
| `jayess:thread` | Native named workers, join or status join, worker ID and available concurrency | `const handle = api.spawn(addPair, [19, 23]); api.join(handle);` |
| `jayess:time` | Monotonic timestamps, elapsed time and duration conversion | `const started = api.millis(); api.formatDuration(api.elapsed(started));` |
| `jayess:timers` | Sleep tasks, deferred callbacks and intervals, cancellation and dispatch | `const timer = api.setTimeout(() => 42, 1); waitSync(timer.done);` |
| `jayess:workqueue` | Start typed native workers in input order and collect the batch | `api.joinAll(api.runAll([{ callback: addPair, args: [19, 23] }]));` |

### Network and security utilities

| Module | Features | Example |
| --- | --- | --- |
| `jayess:url` | Parse and format URLs, join paths and inspect or update the raw query | `api.parse("https://example.org/app?page=1");` |
| `jayess:querystring` | Parse, query, update and serialize query data | `api.get(api.parse("page=1"), "page");` |
| `jayess:cookie` | Parse cookies and format Set-Cookie fields for HTTP | `api.parse("theme=light; language=en");` |
| `jayess:crypto` | SHA digests and incremental hash handles, HMAC, HKDF, random bytes, PEM, trust-anchor metadata and X.509 chain summaries | `api.sha256(bytes.fromUtf8("hello"));` |
| `jayess:hash` | Hex digests for bytes, text, files and streams | `api.sha256Text("hello");` |
| `jayess:net` | TCP listeners and sockets, async accept and byte I/O, callbacks, deadlines and cancellation | `const listener = api.bind("127.0.0.1", 0); api.localPort(listener); api.close(listener);` |
| `jayess:http` | HTTP and HTTPS client and server, routes, request data, static files, cookies and streamed replies | `const reply = waitSync(api.request({ url: "http://127.0.0.1:3000/" })); api.text(reply);` |
| `jayess:express` | App and router APIs, middleware, request locals, headers, body parsers, static files and managed server lifecycle | `const app = api.express(); app.get("/", (req, res) => res.json({ ok: true }));` |

For TCP, `accept` and `connect` yield socket handles. `read(socket)` yields
bytes, with null at clean EOF. `write(socket, bytes)` waits for the full
buffer to be written. Close the socket or listener with `close(handle)`.
An HTTP client request yields `{ statusCode, headers, body }`. Check the
status before decoding the body with `text(reply)` or `json(reply)`.
For a simple HTTP server, use `http.createServer(handler, options)`,
drive requests with `dispatch(server)`, and release it with `close(server)`.

### Desktop, browser, and media

The WebView recipe uses a `host` created with
`window.create({ title: "Docs", width: 640, height: 440 })` from
`jayess:window`. WebView and WebGUI use WebView2 on Windows, WKWebView on
macOS, or WebKitGTK with X11 on Linux. Install the platform's required
runtime and development libraries. Media playback uses Media Foundation
on Windows and GStreamer with the needed plugins on Linux.

| Module | Features | Example |
| --- | --- | --- |
| `jayess:window` | Native windows, input and close events, RGBA frames, redraw scheduling, fullscreen, DPI and FPS, link opening and execution | `const view = api.create({ title: "Hello", width: 320, height: 160 }); api.run(view);` |
| `jayess:dialog` | Native open/save file pickers, directory selection and task-based message dialogs | `const answer = waitSync(api.message({ title: "Confirm", message: "Continue?", buttons: "okCancel" }));` |
| `jayess:clipboard` | Read or write clipboard text and clear it | `api.writeText("Jayess"); api.readText();` |
| `jayess:layout` | Rectangle construction, containment, intersections and insets, row, column and grid layout | `api.inset(api.rect(0, 0, 100, 40), 4);` |
| `jayess:color` | RGB and RGBA construction, parse and hex output, alpha and mixing | `api.toHex(api.rgb(54, 92, 147));` |
| `jayess:media` | Native audio/video playback on supported Windows and Linux backends, seek, volume, repeat, playback rate and RGBA video frames | `const player = api.openAudio("music.wav"); api.play(player);` |
| `jayess:webview` | Browser child views, bounds, navigation, evaluation, focus, load events and packed assets | `const page = api.create(host, "docs"); api.loadHtml(page, "<h1>Docs</h1>");` |
| `jayess:webgui` | Managed browser windows from URLs, inline HTML and packaged sites, with queued browser scripts and native request handling | `const app = api.load("<h1>Hello</h1>", { title: "Hello" }); app.run("document.title = 'Ready'");` |
| `jayess:cef` | Managed browser APIs backed by bundled Chromium, with native packaging and CEF helper processes | `const app = api.load("<h1>Hello Chromium</h1>"); app.run("document.title = 'Ready'");` |

## Web servers and desktop applications

### Express-style HTTP

Compile this entry using a file API, then open
`http://127.0.0.1:3000/users/42`. Express owns the request loop. Register
routes such as `get`, `post`, `put`, `patch`, and `delete`. Mount a
`Router()` at a prefix with `app.use(prefix, router)`.

```js
import express, { json, requestLog, Router } from "jayess:express";
import { get } from "jayess:object";

function main() {
  const app = express();
  const users = Router();
  app.use(requestLog());
  app.use(json());
  users.get("/:id", (req, res) => res.json({ id: get(req.params, "id") }));
  users.post("/echo", (req, res) => res.status(201).json(req.parsedBody));
  app.use("/users", users);
  return app.listen({ host: "127.0.0.1", port: 3000, maxConcurrentRequests: 32 });
}
```

Two-argument middleware continues if it leaves the response open. A
three-argument handler calls `next()` and completes before the next
handler runs. Sending a response ends that chain. Read `req.query`
and `req.get("Content-Type")` for query fields and headers. The JSON and
URL-encoded parsers fill `req.parsedBody` and preserve raw `req.body`
bytes. Use `req.locals` for per-request state, `app.onError(handler)`
for exceptions, and `res.status(code).set(name, value)` to set response
metadata.

Use `app.use("/assets", serveStatic("public"))` for static files.
`cors()`, `rateLimit()`, `session()`, and `requestLog()` are middleware
factories. Pass `uploads: multipart("temp/uploads")` in listener options
for streamed multipart uploads. Choose body size and file limits before
accepting uploads. `res.stream(reader)` and `res.streamText(producer)`
send chunks from a stream or an async producer that returns null at EOF.

Listener options include `maxBodyBytes`, `maxConcurrentRequests`,
`headerTimeoutMillis`, `bodyTimeoutMillis`, `handlerTimeoutMillis`,
`shutdownTimeoutMillis`, and `tls: { certificate, privateKey }` with
PEM text. Use `app.listen(options, (port, stop) => { ... })` to receive
the bound port and a stop callback. `app.close()` or `stop()` stops
accepting new requests and lets current work finish within the deadline.

### Native windows

Use window functions to work with native input, DPI, and your own drawing.
The example presents one pixel of RGBA data and handles the window
lifecycle. Use `requestRender` to queue a new frame and
`addEventListener` or `dispatchEvents` for input. `requestFrame` and
`setFps` control frame scheduling. A frame buffer is tightly packed RGBA
with four bytes per pixel. Supply its width and height in pixels.

```js
import { fromArray } from "jayess:bytes";
import * as window from "jayess:window";

function main() {
  const view = window.create({ title: "Hello", width: 320, height: 160 });
  window.present(view, fromArray([54, 92, 147, 255]), 1, 1);
  window.run(view);
  return 0;
}
```

### Browser UI with native requests

Use `open(url, options?)` for HTTP or HTTPS and `load(html, options?)`
for an inline page. The file call `load("./site/index.html", ["./site/app.js"])`
packs the page and named assets. `loadDir("./site")` packs the directory
and loads its root `index.html`. `loadDir("help.html", "./site")` selects
an entry inside that directory. Use source-relative literals for asset
paths. A directory without the default index gets a missing-index page.

Save the Jayess entry as `main.js` and its HTML as `site/index.html`.
The library owns the window and browser event loop. `window.run(script)`
queues code for the page. `onRequest` receives a job name and a string
payload, and its string result resolves the page's request. Use the same
API from `jayess:cef` for a bundled Chromium application. The request
bridge applies to the top-level packaged page or original URL origin.
Register one native handler per window and dispatch inside it by job name.
Serialize structured payloads as JSON strings if needed.

```js
import { loadDir } from "jayess:webgui";

function main() {
  const app = loadDir("./site", {
    title: "Notes",
    width: 640,
    height: 480,
    x: 80,
    y: 90,
    opacity: 0.95,
    alwaysOnTop: false,
    resizable: true,
  });
  app.onRequest((job, name) => job === "greet" ? `Hello, ${name}` : "Unknown request");
  app.run("document.title = 'Ready'");
  return 0;
}
```

```html
<!doctype html>
<meta charset="utf-8">
<button id="greet">Greet</button>
<p id="reply"></p>
<script>
  document.querySelector("#greet").addEventListener("click", async () => {
    const reply = await window.jayess.request("greet", "Ada");
    document.querySelector("#reply").textContent = reply;
  });
</script>
```

`width` and `height` are logical pixels. `x` and `y` request a position in
physical desktop pixels. Set `frame: false` to draw a title bar in HTML.
Browser JavaScript can then call `window.jayess.controls.drag()` on
primary-button pointer down, or `minimize()`, `toggleMaximize()`, and
`close()` on that controls object from button handlers. Pass
`minimizable`, `maximizable`, or `closable` to enable or disable those
actions.

For a native GPU viewport, use
`app.attachRenderer(260, (host, frame) => draw(host, frame.viewportWidth, frame.deltaSeconds))`
with an imported Rust `draw` function. The first argument reserves a
260-logical-pixel browser panel. In the Rust signature register
`Arc<winit::window::Window>`, `u32`, and `f64` parameters and a `bool`
result. Use `winit` 0.30.13 for this window handle. The callback receives
the native host and frame timing. Return true when you present a frame,
and release GPU resources on a `frame.closing` callback. Call
`app.detachRenderer()` to return the browser to the full window.

When using CEF, distribute the executable, Chromium runtime files, and
locales together on Windows or Linux. Windows MSVC builds also stage a
matching CEF client DLL. macOS compilation creates an app bundle with the
framework and helper apps. Distribute that bundle as a unit. Native macOS
launch verification is pending.
