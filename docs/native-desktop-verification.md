# Native desktop verification

Run the desktop probes from a checkout on the operating system under test. They use Node.js and Cargo for the builds, write temporary projects under `temp/`, and print the paths to the verified artifacts.

```sh
node custom-test/native-desktop/run.js
```

| Probe | Verification |
| --- | --- |
| [Native window](window.md) | Defers RGBA frames while hidden, presents the latest frame when shown, and closes the window. |
| [Native dialogs](dialog.md) | Verifies option validation and builds a probe with interactive picker and message options. |
| [WebView](webview.md) | Loads inline and packaged pages, runs a styled form, loads a localhost page, and checks layout, focus, and cleanup. |
| [Desktop launcher](desktop-application-icons.md) | Launches the generated artifact and verifies that its executable wrote a marker. |
| [Standalone package](standalone-compiler.md) | Packs the npm source library, builds a consumer, and uses it to build a second compiler that compiles a Rust-linked sample. |

The window and browser probes require an active desktop session. The Linux WebView uses X11 and needs the WebKitGTK development libraries. The Linux launcher uses `gio launch`. The macOS launcher uses `open` to start the bundle and wait for it to exit. [WebView platform requirements](https://docs.rs/wry/0.58.2/wry/#platform-considerations) · [GIO manual](https://man.archlinux.org/man/core/glib2/gio.1.en) · [macOS `open` manual](https://man.freebsd.org/cgi/man.cgi?manpath=macOS+26.7&query=open&sektion=1)

Run `node --test test/native-media.test.js` for native audio playback and RGBA video decoding. [Native media](media.md)

## Verified platforms

In an isolated Alpine Linux guest,
GIO launched the generated desktop entry from a path containing spaces, `%`,
and `=`. The packed Linux consumer emitted the same Rust as the Windows
consumer and used Linux Cargo to build a second compiler. The second-generation
compiler built and ran the numeric Rust import, typed scalar import, and
protected control-flow probes. Each printed `42`.

A later Alpine run rebuilt the standalone compiler with vendored Cargo
dependencies. It generated a shared library that the native Rust host
loaded and called, then built and ran the Rust discovery, collection, and
parameter binding probes. Each source-only project matched its native build.
[Standalone shared libraries](standalone-shared-library.md)

The packed compiler also rebuilt itself and verified computed class
declarations, nested Rust byte borrows, and worker channels and queues in
Alpine Linux. Its source-only and native builds emitted identical Rust for
those probes. The generated dictionary and tagged-union headers compiled
as C, and the Linux host called and released both library layouts.
[Standalone compiler coverage](standalone-compiler.md#current-language-coverage)

The Linux self-hosting probes also exercised synchronous and async
generators, labeled cleanup, cursor ownership, class layouts,
iterator helpers, and owned Rust range returns. The Rust from source-only
generation matched the native-build source for each executable probe.
[Standalone generators](standalone-generators.md) ·
[Standalone iterator helpers](standalone-iterators.md)

The Windows window and dialog executables were built through the Node.js and
standalone compilers. The standalone probe compared Rust-only and native
projects. The Windows WebView probe loaded a packaged page and a local HTTP
page, checked explicit child bounds and focus, and released its child on
close. [Focused desktop probes](standalone-desktop.md#focused-executable-probes)
