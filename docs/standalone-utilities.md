# Standard utilities in the standalone compiler

The compiler source package can emit Rust projects and build native
executables for these utilities. The Node-hosted and standalone compilers
share Rust implementations for markup, terminal codes, compression,
archives, dates, cryptography, certificates, and filesystem operations.

| Modules | Supported operations |
| --- | --- |
| [HTML](html.md), [Markdown](markdown.md), [terminal](terminal.md), [log](json-log.md) | Markup construction and sanitization, Markdown tokens and HTML rendering, terminal codes and dimensions, and text and JSON logging |
| [Map](collections-map.md), [set](collections-set.md), [events](events.md) | Insertion-ordered snapshots, alias identity, set algebra, and named callbacks with one-shot registration and removal |
| [Compression](compress.md), [archives](archive.md) | Stored DEFLATE, gzip, tar data and file I/O, and directory packing and extraction |
| [Watch](watch.md), [key/value storage](kv.md) | Sorted filesystem changes and JSON stores with synchronous and deferred operations |
| [Dates](date.md) | UTC timestamps, local calendar dates and periods, and time-zone clock formatting |
| [Hashing](hash.md), [cryptography](crypto.md) | Byte, text, and file digests, incremental hashes, HMAC, HKDF-SHA256, and random bytes |
| [PEM and X.509](crypto.md) | PEM containers, trust-anchor lookup, fingerprints, certificate validity windows, and ordered chain metadata |

Empty maps and sets are falsey. Snapshots retain stored value identity.
Collection writes and event subscriptions use the same owner checks as
arrays, dictionaries, and closure captures. Events check the shape of
emitted values against the examples supplied to `events.create`.

## Build modes

`transpileFile()` writes the Rust and Cargo manifest used by `compileFile()`.
Pure `transpile()` emits utilities that use bundled Rust, including PEM
parsing. Calls that need Tar, cap-std, Chrono, Jiff, Ring, or x509-parser
require a file project so the compiler can write their pinned Cargo
dependencies. Type predicates such as `isDate`, `isStore`, and `isHash` can
emit Rust from a source string.

## Run a probe

From the repository root, build one or more programs from `custom-test/`.

```powershell
node custom-test/standalone-compiler/run-utilities.js collections-map archive-directory date-zone-clock
```

The runner generates Rust and builds in `temp/`. It checks that both modes
produce the same Rust and Cargo manifest, runs the programs, and prints the
executables it placed in each feature's `dist/` directory. With no arguments
it builds the full utility set. Run file-based probes from a writable
working directory. The X.509 probes use fixtures relative to the repository
root when launched directly.
