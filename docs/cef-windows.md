# Package a Windows CEF app

Both compilers build the Jayess app as a client DLL and package Chromium's
sandbox bootstrap as the executable returned by `compileFile()`. The bootstrap
passes its sandbox context to the app and Chromium subprocesses.
[CEF sandbox setup](https://chromiumembedded.github.io/cef/sandbox_setup#usage)

Keep the executable and its same-named DLL beside `libcef.dll`, the CEF data
files, and the `locales` directory. For example, a versioned build includes
`jayess_program-1.2.3.exe` and `jayess_program-1.2.3.dll`. Rename both files
together if you give the app a different executable name.

The project's `package.json` controls the console and the launcher icon.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "console": false,
    "icon": "assets/viewer.png"
  }
}
```

`transpileFile()` emits the client DLL target and the bootstrap staging code.
For a manual Cargo build, use `cargo build --lib` and copy
`jayess_cef_launcher.exe` from the app's build script output directory beside
the DLL, using the DLL's stem for the executable. `compileFile()` does the
copy and applies versioned filenames automatically.

Run `node custom-test/cef/run.js --verify` on Windows to check the packaged
app's page-to-native communication and clean shutdown. The probe also checks
that Chromium's renderers run at low or untrusted integrity.
[Windows integrity levels](https://learn.microsoft.com/windows/win32/secauthz/well-known-sids)
