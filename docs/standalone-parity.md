# Standalone compiler coverage

The [compiler library guide](standalone-compiler.md#current-language-coverage)
describes the language and runtime surface available to Jayess programs
that import the compiler. The [standard library inventory](standard-library-matrix.md)
describes the broader Rust backend surface.

## Standard modules

Data, collection, and utility modules build through the compiler source
package. Hashing supports incremental reads from standalone streams.
[Utility probes](standalone-utilities.md) · [Hashing](hash.md)

## Network and host APIs

The standalone compiler builds TCP, file and subprocess streams, scheduled
timers, and HTTP and HTTPS programs. The network probes exercise clients,
handlers, cookies, routing, and buffered and streamed replies.
[Standalone host I/O](standalone-host-io.md) · [Standalone network APIs](standalone-network.md)

## Native applications

The standalone compiler builds native windows with input callbacks and RGBA
frame presentation. Clipboard, dialogs, WebView, audio, and video use platform
backends. [Standalone desktop applications](standalone-desktop.md)

The desktop probes build through the standalone library and compare the
Rust-only and native projects. [Desktop verification](native-desktop-verification.md) · [Implementation checklist](../checklist.md)
