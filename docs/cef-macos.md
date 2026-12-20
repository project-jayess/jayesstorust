# macOS CEF app bundles

Build a Jayess app that imports `jayess:cef` on macOS with the Node.js
compiler or the standalone Jayess library. `compileFile()` returns
`bundlePath` for the app and `executablePath` for its binary inside
`Contents/MacOS`. A configured application icon is copied into
`Contents/Resources` and returned as `iconPath`.

```js
import { compileFile, transpileFile } from "jayesstorust";

transpileFile("src/main.js", "temp/viewer-rust");
const result = await compileFile("src/main.js", "temp/viewer-build");
console.log(result.bundlePath);
```

`transpileFile()` emits the Rust project and bundle tool source without
invoking Cargo. When versioned artifacts are enabled, the package version
is included in the bundle, executable, and helper names. Open the `.app`
as a unit in Finder.

The bundle preserves CEF's framework layout, including any relative
symlinks, and includes a helper app for each browser subprocess role.
The helpers reuse the generated executable. In a helper app it initializes
the bundled Chromium sandbox library before loading Chromium.
Follow CEF's signing and notarization instructions when distributing the app.
[CEF sandbox setup](https://chromiumembedded.github.io/cef/sandbox_setup#macos)

Run `node custom-test/cef/run.js --verify` from a macOS desktop session.
The probe checks a request from packed HTML to native Jayess and waits for
the app to exit. It saves the complete bundle under `custom-test/cef/dist/`.

In a Linux guest, the generated bundle tool preserved all 233 files from
CEF 158.0.7's Apple Silicon framework and wrote the five helper apps with
the expected executable metadata. This distribution ships a flat
framework layout. The automated fixture also exercises a versioned
framework with relative symlinks. [CEF build archives](https://cef-builds.spotifycdn.com/index.html)

Both generated projects pass an Apple Silicon Rust target check. Native
launch, page requests, and shutdown on macOS are tracked in the
[checklist](../checklist.md).
