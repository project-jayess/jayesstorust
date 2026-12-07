# Jayess development roadmap

These notes carry forward language decisions and unfinished work from the original Jayess-to-C++ project. The [implementation checklist](../checklist.md) tracks delivery, the [language design](../Jayess.md) defines current policy, and the [Rust documentation](../docs/overview.md) describes available behavior.

## Language and compiler

- [Classes and inheritance](classes.md) covers construction, dispatch, private names, and class definition order.
- [Async tasks and scheduling](async.md) covers suspension, cancellation, deadlines, and completion-order helpers.
- [Generators](generators.md) covers yields in additional expression positions, resumption, and completion.
- [Types, ownership, and exceptions](types-and-ownership.md) covers recursive inference, callable arity, capture cycles, and thrown values.
- [Module resolution](modules.md) covers export contracts, package diagnostics, and async initialization.

## Standard library and rendering

- [Collection helpers](collections.md) covers the planned array and object operations.
- [I/O and networking](io-and-networking.md) covers stream, subprocess, and HTTP follow-up.
- [Graphics and GPU](gpu.md) covers optional acceleration and the proposed native SDK boundary.
- [Scene interaction](scene-interaction.md) covers hit testing, text editing, scroll behavior, and frame scheduling.

The roadmap preserves language and public API details that still guide Rust work. The Rust [compiler architecture](../docs/compiler-architecture.md) and [standard-library architecture](../docs/standard-library.md) guide implementation choices.
