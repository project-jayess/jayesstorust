# Manual Jayess feature probes

Keep one directory per feature. Store Jayess source in `custom-test/<feature>/src/`. Probe runners print the executable path after a successful run. Probes with persistent output keep generated Rust in `custom-test/<feature>/rust/` and their executables in `custom-test/<feature>/dist/`. Use `test/` for automated regressions.

From PowerShell, run a probe and launch the executable path it prints.

```powershell
node custom-test/arithmetic/run.js
```

On Windows, the shared-library probe produces `dist/host.exe` and
`dist/jayess_program-1.2.3.dll`. Pass the DLL path when running the host directly.

Run each probe from the repository root:

| Probe | Command | Behavior |
| --- | --- | --- |
| Arithmetic | `node custom-test/arithmetic/run.js` | Numeric operators and precedence |
| Console | `node custom-test/console/run.js` | Direct terminal output through `console.print()` |
| Numeric modules | `node custom-test/numeric-modules/run.js` | Math, numeric predicates, and strict parsing. The executable in `custom-test/numeric-modules/dist/` prints the argument evaluation order and `42`. |
| Bindings | `node custom-test/bindings/run.js` | Nested lexical scope, shadowing, and outer assignment |
| Functions | `node custom-test/functions/run.js` | Forward calls, numeric parameters, and parameter reassignment |
| Callable values | `node custom-test/callable-values/run.js` | Named function identity, arrows, callbacks, and nullable results |
| Callable destructuring | `node custom-test/callable-destructuring/run.js` | Nested patterns in named values, arrows, and escaping closures. The executable in `custom-test/callable-destructuring/dist/` prints `42`. |
| Optional chaining | `node custom-test/optional-chaining/run.js` | Optional calls and member reads with lazy keys and arguments |
| Function parameters | `node custom-test/function-parameters/run.js` | Call-site types, omitted arguments, defaults, rest, and parameter patterns |
| Conditionals | `node custom-test/conditionals/run.js` | Recursive functions, comparisons, and branching |
| Loops | `node custom-test/loops/run.js` | Loop control, null truthiness, and short-circuit evaluation |
| For and do loops | `node custom-test/for-do-loops/run.js` | Destructured loop initializers, updates, and post-tested loops |
| Iteration | `node custom-test/iteration/run.js` | Array values, object keys, and Unicode string iteration |
| Switch | `node custom-test/switch/run.js` | Exact-kind matching, no fallthrough, and switch inside a loop |
| Ownership | `node custom-test/ownership/run.js` | Aliased strings returned across scope boundaries |
| Closures | `node custom-test/closures/run.js` | Escaping nested closures that share a mutable capture |
| Objects | `node custom-test/objects/run.js` | Identity and returned objects that store closures |
| Arrays | `node custom-test/arrays/run.js` | Indexed mutation through an alias and a stored closure |
| Dynamic index | `node custom-test/dynamic-index/run.js` | Nullable array reads and lazy fallback |
| Computed keys | `node custom-test/computed-keys/run.js` | Dynamic object reads and computed destructuring |
| Aggregate writes | `node custom-test/aggregate-writes/run.js` | Dynamic writes, member targets, alias mutation, and evaluation order |
| Heterogeneous writes | `node custom-test/heterogeneous-writes/run.js` | Slot-specific runtime type checks for computed assignments |
| Dynamic rest | `node custom-test/dynamic-rest/run.js` | Computed key exclusion and present null fields |
| Mixed values | `node custom-test/mixed-values/run.js` | Heterogeneous reads, mixed returns, and conditional expressions |
| Destructuring | `node custom-test/destructuring/run.js` | Nested declaration patterns and one-time evaluation |
| Pattern defaults | `node custom-test/pattern-defaults/run.js` | Null-only defaults, rest projections, and pattern assignments |
| Modules | `node custom-test/modules/run.js` | Relative imports, re-exports, and multi-file Rust generation |
| Compiler library | `node custom-test/standalone-compiler/run.js` | Builds a Jayess app that imports the compiler package. The app emits Rust and builds a sample under `temp/`. |
| Application icon | `node custom-test/application-icon/run.js` | Reads the icon from `package.json` and builds a sample. On Windows MSVC the executable carries the icon. |
| Module initialization | `node custom-test/module-initialization/run.js` | Live values and dependency initialization order |
| Rust crates | `node custom-test/rust-crates/run.js` | A generated executable calling an explicit local Rust crate |
| Shared library | `node custom-test/shared-library/run.js` | A native host loads the generated library and calls its export |
| Skia raster | `node custom-test/skia-raster/run.js` | Off-screen Skia rendering to a PNG beside the executable. The first build may fetch native dependencies. |
| Skia canvas | `node custom-test/skia-canvas/run.js` | Packaged image and canvas APIs, surface aliases, and deterministic PNG output |
| Skia window | `node custom-test/skia-window/run.js` | Native presentation of the Skia scene. The runner closes after one frame. Open the copied executable directly for the interactive window. |
| Skia window module | `node custom-test/skia-window-module/run.js` | Packaged window lifecycle and XML scene presentation. Run the copied executable directly to resize the window or click to redraw. |
| Window event batches | `node custom-test/window-event-batch/run.js` | Native queue draining and repeatable iteration over normalized event records |
| Window event dispatch | `node custom-test/window-event-dispatch/run.js` | Contextually typed callbacks, captured state, and window API calls during dispatch |
| Recursive returns | `node custom-test/recursive-return/run.js` | Base-case inference for recursive functions returning strings and records |
| Mutable widening | `node custom-test/mutable-widening/run.js` | Scalar unions, captured writes, and lexical shadowing |
| Call result widening | `node custom-test/call-result-widening/run.js` | Scalar and nullable results from imported functions widen local bindings |
| Resizable arrays | `node custom-test/resizable-array/run.js` | Shared scalar storage, growth, shrinkage, and snapshot iteration |
| Mutable objects | `node custom-test/mutable-object/run.js` | Scalar field insertion, removal, aliasing, and key snapshots |
| Container ownership | `node custom-test/container-ownership/run.js` | Shared identity and lifetime for fixed aggregates and nested mutable containers |
| Container callbacks | `node custom-test/container-callbacks/run.js` | Stored closures retain scalar state, fixed records, and other verified callbacks |
| Native threads | `node custom-test/native-threads/run.js` | Spawn two numeric workers and join their results |
| Thread value transfer | `node custom-test/thread-transfer/run.js` | Copy strings, mixed values, and fixed records across a native worker boundary |
| Thread channels | `node custom-test/thread-channel/run.js` | Exchange copied messages across a shared native queue |
| Checked thread joins | `node custom-test/thread-join-result/run.js` | Report a worker panic while the caller continues |
| Language exceptions | `node custom-test/language-exceptions/run.js` | Catch string exceptions and exercise worker rethrows and checked joins |
| Language cleanup | `node custom-test/language-finally/run.js` | Run cleanup after normal completion, return, and throw |
| Protected loop control | `node custom-test/language-protected-loops/run.js` | Run nested cleanup before loop and switch transfers |
| Deferred window rendering | `node custom-test/window-render-queue/run.js` | Schedule Skia canvases and verify that a hidden window presents after it is shown |
| Skia XML scene | `node custom-test/skia-xml-scene/run.js` | Byte-identical PNGs from automatic rendering and explicit redraw |
| Scene markup | `node custom-test/scene-markup/run.js` | JSX-style source emits escaped XML and renders it through Skia |
| Scene components | `node custom-test/scene-components/run.js` | Reusable markup functions, props, and typed child composition |
| Skia scene mutation | `node custom-test/skia-scene-mutation/run.js` | Native executable and PNGs demonstrating updates, rollback, and independent canvases under `custom-test/skia-scene-mutation/dist/` |
| Skia scene damage | `node custom-test/skia-scene-damage/run.js` | Native executable and paired PNGs for partial and full redraws under `custom-test/skia-scene-damage/dist/` |
| Skia scene shapes | `node custom-test/skia-scene-shapes/run.js` | Native executable and PNGs for capsules, triangles, polygons, and outlined updates under `custom-test/skia-scene-shapes/dist/` |
| Skia scene open shapes | `node custom-test/skia-scene-open-shapes/run.js` | Native executable and PNGs for lines, polylines, semiellipses, and pixels under `custom-test/skia-scene-open-shapes/dist/` |
| Skia scene geometry | `node custom-test/skia-scene-geometry/run.js` | Native executable and PNG comparisons for aliases and repeated anchors under `custom-test/skia-scene-geometry/dist/` |
| Skia scene styling | `node custom-test/skia-scene-style/run.js` | Native executable and PNGs for rounded corners, opacity, and update rollback under `custom-test/skia-scene-style/dist/` |
| Skia scene shadows | `node custom-test/skia-scene-shadow/run.js` | Native executable and PNGs for shadow movement and removal under `custom-test/skia-scene-shadow/dist/` |
| Skia scene layout | `node custom-test/skia-scene-layout/run.js` | Native executable and PNGs comparing nested flow and reflow against explicit placement under `custom-test/skia-scene-layout/dist/` |
| Skia responsive layout | `node custom-test/skia-scene-responsive/run.js` | Native executable and PNG comparisons for percentage sizes and constraints under `custom-test/skia-scene-responsive/dist/` |
| Skia layout alignment | `node custom-test/skia-scene-alignment/run.js` | Native executable and PNG comparisons for alignment and space distribution under `custom-test/skia-scene-alignment/dist/` |
| Skia flex layout | `node custom-test/skia-scene-flex/run.js` | Native executable and PNGs comparing growth, shrinkage, stretch, and nested reflow under `custom-test/skia-scene-flex/dist/` |
| Skia XML text | `node custom-test/skia-scene-text/run.js` | Native executable and PNG comparisons for text rendering and stable-ID updates under `custom-test/skia-scene-text/dist/` |
| Skia XML labels | `node custom-test/skia-scene-label/run.js` | Native executable and PNG comparisons for label wrapping and removal under `custom-test/skia-scene-label/dist/` |
| Skia XML images | `node custom-test/skia-scene-image/run.js` | Native executable and PNG comparisons for snapshot isolation and source changes under `custom-test/skia-scene-image/dist/` |
| Skia XML image files | `node custom-test/skia-scene-image-file/run.js` | Native executable and PNG comparisons for local decoding, cache stability, and handle precedence under `custom-test/skia-scene-image-file/dist/` |
| Skia XML animation | `node custom-test/skia-scene-animation/run.js` | Native executable and PNG comparisons for frame timing and independent playback under `custom-test/skia-scene-animation/dist/` |
| Skia XML playback ranges | `node custom-test/skia-scene-playback/run.js` | Native executable and PNG comparisons for range selection and scaled timing under `custom-test/skia-scene-playback/dist/` |
| Skia animation handles | `node custom-test/skia-animation-handle/run.js` | Native executable and PNG comparisons for independent playback from shared decoded frames |
| Filesystem text | `node custom-test/filesystem-text/run.js` | Read, replace, and append UTF-8 files in a scratch directory |
| Filesystem directory | `node custom-test/filesystem-directory/run.js` | Create directories, list sorted entries, rename paths, and remove files in a scratch directory |
| Filesystem metadata | `node custom-test/filesystem-metadata/run.js` | Inspect files and directories and verify copies in a scratch directory |
| Filesystem walk | `node custom-test/filesystem-walk/run.js` | Verify sorted recursive entry records in a scratch directory |
| Filesystem binary | `node custom-test/filesystem-binary/run.js` | Round-trip raw bytes through a file in a scratch directory |
| Byte operations | `node custom-test/bytes-operations/run.js` | Check byte ranges, ordering, and mutation through aliases |
| Byte conversions | `node custom-test/bytes-conversion/run.js` | Verify numeric snapshots and mixed-value type checks |
| Secure byte comparison | `node custom-test/bytes-secure-equals/run.js` | Verify byte comparison and Cargo dependency generation |
| Assertions | `node custom-test/assertions/run.js` | Verify truthiness, exact equality, and exception assertions |
| Lexical paths | `node custom-test/path-lexical/run.js` | Verify path composition and target-native separators |
| Path records | `node custom-test/path-parts/run.js` | Verify path parsing, formatting, and round trips |
| Path resolution | `node custom-test/path-resolution/run.js` | Verify absolute and relative paths without creating target files |
| Process metadata | `node custom-test/process-metadata/run.js` | Verify arguments, environment inspection, and explicit exit |
| Subprocess execution | `node custom-test/subprocess-run/run.js` | Verify child arguments, environment, output, and completion checks |
| Subprocess input | `node custom-test/subprocess-input/run.js` | Verify text and binary stdin with concurrent output capture |
| Subprocess timeout | `node custom-test/subprocess-timeout/run.js` | Verify direct-child termination and captured output |
| Subprocess handles | `node custom-test/subprocess-handles/run.js` | Verify spawning, joining, termination, and shared handle state |
| Typed callable patterns | `node custom-test/callable-context-patterns/run.js` | Verify defaults, rest bindings, and computed keys in worker callbacks |
| Inferred call widening | `node custom-test/inferred-call-widening/run.js` | Verify captured local widening through imported Jayess calls |
| Protected call widening | `node custom-test/protected-call-widening/run.js` | Verify local widening from catch and cleanup returns |
| Iteration call widening | `node custom-test/iteration-call-widening/run.js` | Verify local widening from returned elements, characters, and keys |
| Destructured call widening | `node custom-test/destructured-call-widening/run.js` | Verify local widening through callee patterns, defaults, and rest bindings |
| Member call widening | `node custom-test/member-call-widening/run.js` | Verify widening from static, computed, and optional member reads |
| Dynamic call widening | `node custom-test/dynamic-call-widening/run.js` | Verify widening from dynamic arrays, snapshots, and mutable objects |
| First-class call widening | `node custom-test/first-class-call-widening/run.js` | Verify widening from named functions, closures, and optional calls |
| Null refinements | `node custom-test/null-refinements/run.js` | Verify nullable reads after guards, assignments, and branch joins |
| Loop null refinements | `node custom-test/loop-null-refinements/run.js` | Verify nullable reads in guarded loops and after condition or break exits |
| Rust-backed npm package | `node custom-test/npm-rust-package/run.js` | Stage an installed package and resolve its bundled crate from its own Cargo manifest |
| Registry source resolution | `node custom-test/registry-source/run.js` | Resolve an unlocked npm-package crate range against a local Cargo source fixture |
| Rust scalar interop | `node custom-test/rust-scalar-interop/run.js` | Verify booleans, owned and borrowed strings, and unit returns |
| Rust optional scalars | `node custom-test/rust-scalar-interop/run-optional.js` | Verify nullable numbers, booleans, and owned and borrowed strings |
| Rust binary interop | `node custom-test/rust-scalar-interop/run-bytes.js` | Verify owned vectors, borrowed slices, and optional byte buffers |
| Rust result interop | `node custom-test/rust-scalar-interop/run-result.js` | Verify successful results and catchable Rust string errors |
| Rust tuple interop | `node custom-test/rust-scalar-interop/run-tuple.js` | Verify nested, nullable, and fallible tuple returns |
| Rust tuple arguments | `node custom-test/rust-scalar-interop/run-tuple-arguments.js` | Verify fixed-array inputs, borrowed tuple elements, and argument evaluation order |
| Rust optional tuple arguments | `node custom-test/rust-scalar-interop/run-optional-tuple-arguments.js` | Verify preserved nested presence and borrows for optional tuple inputs |
| Rust scalar sequences | `node custom-test/rust-scalar-interop/run-sequences.js` | Verify numeric and boolean vectors and slices across Rust imports |
| Rust string sequences | `node custom-test/rust-string-sequences/run.js` | Verify UTF-8 vectors, borrowed slices, and optional string sequences |

Executable probes print their result and verify exit code 42. The shared-library host prints the exported function's result after checking it.
