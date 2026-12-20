# Jayess compiler library

The standalone compiler's lexer, parser, module resolver, and Rust emitter
are written in Jayess. A compiled application can import the compiler and
call it in the same process. Generated Rust uses native runtime primitives
for filesystem access and subprocesses.

## Import the compiler

Install a tarball of this checkout in your Jayess project with
`npm install <path-to-tarball>`. The package's `jayess` export condition
selects the compiler library's source. Build your app with a Jayess
compiler that supports exclusive creation of output directories and files
with `jayess:fs.createDirectorySync` and `jayess:fs.writeNewTextSync`.

```js
import { transpile, transpileFile, compileFile } from "jayesstorust";
import { print } from "jayess:console";

function main() {
  const rust = transpile("function main() { return 42; }");
  print(rust);

  const generated = transpileFile("example.js", "temp/example-rust");
  print(generated.entryPath);

  const built = compileFile("example.js", "temp/example-program");
  print(built.executablePath);
}
```

| API | Result | Tools needed at runtime |
| --- | --- | --- |
| `transpile(source, options?)` | Deterministic Rust source string for an in-memory module | None |
| `transpileFile(entry, output, options?)` | Generates a Cargo project and returns `{ manifestPath, entryPath, headerPath }` | None |
| `compileFile(entry, output, options?)` | Builds synchronously and adds `executablePath`, `libraryPath`, `desktopPath`, `bundlePath`, and `iconPath` | Cargo and a Rust toolchain |

Use a new or empty output directory. File generation resolves imports
relative to the source files. The in-memory API accepts supported
standard library imports and reports source dependencies that require
`transpileFile`.

Pass `{ packageJson: "path/to/package.json" }` to either file API to
select the manifest explicitly. The library reads supported settings
from its `jayess` object. [Project settings and executable icons](project-settings.md)

File calls can also override the diagnostic filename, Rust crate declarations,
and artifact versioning. [Standalone compiler options](standalone-project-options.md)

Pass `{ cargoManifest: "path/to/Cargo.toml" }` to select the dependency
manifest for Rust imports. [Standalone Cargo dependencies](standalone-cargo.md)

Shared-library builds return `headerPath` and `libraryPath`. Executable
builds return `executablePath`. Artifact fields for other project kinds are
null. [Standalone shared libraries](standalone-shared-library.md)

An icon-bearing build returns a Linux launcher or macOS app bundle
alongside the executable. The desktop artifact fields are nullable.
[Desktop launchers and bundle icons](desktop-application-icons.md)

## Run the consumer example

From the repository root, build and run the example Jayess application.

```sh
node custom-test/standalone-compiler/run.js
```

The runner stages the package under `temp/` and uses the Node.js compiler
to build the consumer. The compiled consumer calls the library in its own
process, generates Rust, and builds two examples that print `42`. The first
uses optional property and index reads. The package example uses namespace
imports and exact and patterned npm exports. The runner prints both
executable paths reported by Cargo.

Pass `--packed` to build the consumer from the npm tarball. Add
`--self-host` to build a second compiler through the first and use it to
run Rust interop, parameter binding, control flow, closure, Cargo, template,
string, path, and shared-library probes. [Native verification](native-desktop-verification.md)

## Current language coverage

The library implements the compiler core written in Jayess. It handles
named functions and parameters with defaults, lexical bindings, scalar
values, arrays and records, conditionals, `while`, `do...while`, classic
`for`, and `for...of`. [Standalone loops](standalone-loops.md)
Key iteration snapshots fields, and labeled transfers honor cleanup.
Switches evaluate computed case labels in order and scope each arm
independently. [Switch case expressions](switch-case-expressions.md)
Protected blocks handle thrown values and run `finally` before replaying
pending returns and loop transfers. [Standalone exceptions](standalone-exceptions.md)
Fixed array and object spread and local binding patterns work in both file
build modes. [Standalone aggregates](standalone-aggregates.md)
Named functions and arrows can destructure parameters with ordered defaults.
[Destructured parameters](standalone-parameters.md)
Named callable values, expression and block arrows, mutable and immutable
captures, rest parameters, and call spread work in both modes.
[Standalone callable values](standalone-callables.md)
Async functions and arrows support deferred tasks, awaits, delays, and
awaited cleanup. Local task helpers support recovery, retries, and batches.
Task selection and cancellation use the same local scheduler.
[Standalone async](standalone-async.md) · [Task selection](standalone-task-selection.md)
Generators suspend across yields, delegation, and protected cleanup.
Async cursors share the task scheduler, including cancelled and resumed
pulls. [Standalone generators](standalone-generators.md)
Named Jayess functions can run on native threads. Async worker tasks
participate in selection and task controls. [Standalone workers](standalone-workers.md)
Channels carry copied messages and work queues launch and join named worker
batches. [Standalone channels and work queues](standalone-worker-queues.md)
Named classes support inheritance, private and public members, statics,
bound method values, async methods, and computed declarations.
[Standalone classes](standalone-classes.md) · [Computed class declarations](standalone-class-keys.md)
Known class layouts inform field assignments and inheritance diagnostics.
Named calls carry shape evidence for class layouts and generator examples.
[Standalone class layouts](standalone-class-layouts.md) · [Shape inference](standalone-shape-flow.md)
Known callable values preserve receiver and capture shapes through
indirect calls. Recursive call shapes combine return alternatives.
[Callable shapes](standalone-call-shapes.md) · [Caller-dependent field checks](standalone-caller-shapes.md)
Cycle checks walk retained owners across scope and suspension boundaries.
[Ownership checks](standalone-ownership.md)
Templates interpolate scalar expressions in source order.
[Template literals](template-literals.md)
The array library provides callback traversal and immutable sequence snapshots.
[Standalone array callbacks](standalone-array-callbacks.md)
The [math](math.md) and [number](number.md) modules support the same operations
in both compilers. Run `node custom-test/numeric-modules/run-standalone.js`
for the standalone build of the shared numeric probe.
Lexical and working-directory path helpers and literal string operations
work in both compilers. [Path helpers](path.md) · [String helpers](string.md)
Byte ranges, shared buffers, text and byte encodings, and synchronous,
deferred, and background file data operations run through the standalone
library. [Standalone file data](standalone-file-data.md)
Path metadata, directory walks, recursive operations, JSON files, and
temporary entries share synchronous, deferred, and background execution paths.
[Standalone filesystem](standalone-filesystem.md)
Process and OS metadata, exit status, URL parts, and query-string helpers
also run through the standalone library.
[Host modules](standalone-host-modules.md) · [URLs](url.md) · [Forms](form.md) · [UUIDs](uuid.md)
Dotenv and INI use the same native parsers and formatters in both compilers.
[Dotenv](dotenv.md) · [INI](ini.md)
Configuration file loaders use the same formats and shallow overlay rules.
JSON, INI, and dotenv loaders can emit projects without Cargo dependencies.
TOML and automatic format selection register the pinned TOML crate.
[Configuration loading](config.md)
CSV parsing and formatting share a Rust implementation, and path globs
share matching and filesystem traversal. Assertions use Jayess
truthiness and identity, and the native test runner awaits cases in
source order. [CSV](csv.md) · [Globs](glob.md) · [Assertions](assertions.md) · [Test runner](native-test-runner.md)
YAML and XML expose data trees through the JSON API. Regexes, validation
schemas, and TCP endpoints carry owned Rust data through the standalone
value runtime. MIME and cookie codecs, CLI parsing, and the monotonic
clock share their Rust implementations with the Node.js compiler.
[Native values and build modes](standalone-native-data.md)
HTML, Markdown, logging, terminal controls, maps, sets, event emitters,
archives, compression, file watchers, JSON stores, dates, byte, text,
and file digests, and PEM and X.509 helpers also run through the library.
[Utility coverage and runnable probes](standalone-utilities.md)
File streams, subprocesses, and scheduled callbacks use the standalone
runtime. TCP, HTTP, and HTTPS share its local task scheduler.
[Streams, subprocesses, and timers](standalone-host-io.md) · [TCP, HTTP, and HTTPS](standalone-network.md)
Optional property and index reads return `null` for a null receiver
and skip a computed key on that path. The module linker supports default
imports, live module values through named and namespace imports, and re-exports.
[Standalone static modules](standalone-modules.md)
JSX produces XML-backed markup with ordered children and component props.
Native desktop applications can use window input and RGBA frame presentation,
clipboard, dialogs, WebView, and media.
[Standalone JSX](standalone-jsx.md) · [Desktop applications](standalone-desktop.md)
File-based imports support relative sources, exact npm export
keys, and subpath patterns. Exact keys take priority, then the most specific
pattern wins. `jayess` conditions, fallback source lists, and blocked subpaths
apply to both exact keys and patterns.
Call sites check argument counts and known value kinds. Other value kinds
are checked by the generated runtime. File APIs accept declared Rust
signatures or discover them for supported scalars, collections, and
owned, pinned, and borrowed pointers. Mutable byte borrows retain the
original Jayess buffer for the duration of the Rust call.
Native builds can resolve uncached registry sources through Cargo.
[Standalone Rust imports](standalone-rust-imports.md) · [Mutable byte buffers](standalone-rust-bytes.md)
Iterator helpers and owned Rust range returns share the generator cursor.
[Standalone iterator helpers](standalone-iterators.md)
File APIs can also build programs that use `jayess:toml`.
[TOML configuration](toml.md)
Shared libraries can export fixed aggregates, sequences, resizable arrays,
byte buffers, dictionaries, and tagged unions with explicit ABI descriptors.
[Sequences](standalone-abi-sequences.md) · [Dictionaries](standalone-abi-dictionaries.md) · [Tagged unions](standalone-abi-unions.md)
The object library supports mutable dictionary construction and updates
and ordered snapshots of entries. [Standalone dictionaries](standalone-abi-dictionaries.md)

[Remaining standalone coverage](standalone-parity.md) tracks the standard
modules and native application features still in development.
