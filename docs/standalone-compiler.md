# Jayess compiler library

The standalone compiler's lexer, parser, module resolver, and Rust emitter
are written in Jayess. A compiled application can import the compiler and
call it in the same process. Generated Rust uses native runtime primitives
for filesystem access and subprocesses.

## Import the compiler

Install a tarball of this checkout in your Jayess project with
`npm install <path-to-tarball>`. The package's `jayess` export condition
selects the compiler library's source. Build your app with a Jayess
compiler that supports `jayess:fs.writeNewTextSync`, which the library
uses to create output files exclusively.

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
| `transpile(source)` | Deterministic Rust source string for an in-memory module | None |
| `transpileFile(entry, output, options?)` | Generates a Cargo project and returns `{ manifestPath, entryPath }` | None |
| `compileFile(entry, output, options?)` | Builds synchronously and returns `{ manifestPath, entryPath, executablePath }` | Cargo and a Rust toolchain |

Use a new or empty output directory. File generation resolves imports
relative to the source files. The in-memory API accepts supported
standard library imports and reports source dependencies that require
`transpileFile`.

Pass `{ packageJson: "path/to/package.json" }` to either file API to
select the manifest explicitly. The library reads supported settings
from its `jayess` object. [Project settings and executable icons](project-settings.md)

## Run the consumer example

From the repository root, build and run the example Jayess application.

```sh
node custom-test/standalone-compiler/run.js
```

The runner stages the package under `temp/` and uses the Node.js compiler
to build the consumer. The compiled consumer calls the library in its own
process, generates Rust, and builds an example that prints `42`. It locates
the resulting executable through Cargo's artifact metadata on the host.

## Current language coverage

The library implements the compiler core written in Jayess. It handles
named functions and parameters with defaults, lexical bindings, scalar
values, arrays and records, conditionals, `while`, `for...of`, and named
imports. File-based imports support relative sources and exact npm
package exports, including `jayess` conditions and fallback source lists.
The native runtime checks value kinds at use sites.

Classes, closures, async functions, Rust interop, npm export patterns,
and most standard library modules remain in the Node.js compiler.
Static type analysis, lifetime analysis, and feature parity are tracked
in the [implementation checklist](../checklist.md#pending-work).
