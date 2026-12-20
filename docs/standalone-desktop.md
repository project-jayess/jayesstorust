# Standalone desktop applications

The Jayess compiler library can emit native desktop projects using
`jayess:window`, `jayess:dialog`, `jayess:webview`, and `jayess:media`. It
selects platform crates when the program uses those modules.
[Standalone compiler](standalone-compiler.md)

Use `jayess:webgui` to open a standalone browser window in one call.
[WebGUI](webgui.md)

Use `transpileFile(input, output)` to write the Rust project. Use
`compileFile(input, output)` to build a native executable with Cargo.
Both modes generate the same Rust and manifest for the same settings.

A native app can present an application-defined frame with
`window.present(view, pixels, width, height)` or schedule one with
`window.requestRender(view, pixels, width, height)`. Use a tightly packed
RGBA `jayess:bytes` buffer. The application owns drawing and input handling.
[Window API and example](window.md) · [Window listeners](window-callbacks.md)

## Focused executable probes

| Command | Verification |
| --- | --- |
| `node custom-test/window-listeners/run-standalone.js` | Native events, one-shot frame callbacks, and closure from a callback. |
| `node custom-test/standalone-jsx/run.js` | XML-backed markup, components, and child interpolation. |
| `node custom-test/standalone-compiler/run.js --packed --self-host` | Native consumer and second-generation compiler from the packaged source. |
