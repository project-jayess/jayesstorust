# Native clipboard

`jayess:clipboard` provides `readText()`, `writeText(text)`, and `clear()`. `readText()` returns a string or null if the clipboard has no text. `writeText()` replaces the clipboard contents with the supplied text, and `clear()` empties it. Host errors raise catchable Jayess exceptions.

The generated Cargo project uses Arboard's text adapter. On Linux the native process may need to stay alive to serve clipboard contents to other applications. Use `transpileFile()` to generate the Rust project or `compileFile()` to build it. [Arboard platform behavior](https://docs.rs/arboard/3.7.0/arboard/struct.Clipboard.html)

Run `node custom-test/clipboard/run.js` to build the native probe. By default it exercises the read path, leaves the clipboard unchanged, and prints `42`. To verify writes and clearing, launch the executable with `--replace-and-clear` in a desktop session where you intend to discard the current clipboard contents.
