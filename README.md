# jayesstorust

Jayess is a JavaScript-like native programming language designed for lexical scope, automatic scope-based memory handling, and no garbage collector. This project translates Jayess into Rust and can compile the generated Rust into a native executable.

## Project status

The compiler supports top-level functions, lexical bindings, conditional control flow, loops, fixed-shape objects, and closures with shared mutable captures. File-based compilation resolves static function imports and exports. See the [feature matrix](docs/feature-matrix.md) for the supported value and syntax forms.

## Workflows

| API | Result | Toolchain |
| --- | --- | --- |
| `transpile(source, options?)` | Returns Rust source for a self-contained Jayess module | Node.js |
| `transpileFile(entryFilename, targetDirname, options?)` | Writes a Cargo project and returns `{ manifestPath, entryPath }` | Node.js |
| `await compileFile(entryFilename, targetDirname, options?)` | Builds through Cargo and returns `executablePath` or `libraryPath` along with the project paths | Node.js and a Rust toolchain |

Use a new or empty output directory for file generation. You can build a previously generated project with `cargo build --manifest-path <output>/Cargo.toml`.

Copy a [starter project](docs/boilerplates.md) to build an Express-style server, a WebGUI or Chromium desktop app, or a Jayess npm package.

## HTTP servers

Build a native HTTP server with `jayess:express`.

```js
import express from "jayess:express";

function main() {
  const app = express();
  app.get("/", (req, res) => res.json({ ok: true }));
  return app.listen(3000);
}
```

Build the demo with `node custom-test/express/run.js`. [Routes, middleware, and options](docs/express.md)

## Project settings

Put file-based compiler settings in the `jayess` object in your project's
`package.json`. A Windows desktop app can specify an icon and launch without a
console window.

Build desktop applications with native windows and OS dialogs. Supply your
own RGBA frames and handle input through the window API. [Native windows](docs/window.md) · [Native dialogs](docs/dialog.md)

Open a desktop browser window with `jayess:webgui`. The page can request
native work and await a reply from compiled Jayess. [WebGUI](docs/webgui.md) · [Requests and replies](docs/webgui-requests.md)

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "icon": "assets/viewer.png",
    "console": false,
    "dirs": ["src", "lib"]
  }
}
```

The file APIs discover the nearest manifest above the entry file. You can
also select one explicitly. If the manifest is absent, the APIs use their
defaults and any options you pass directly.

`jayess.dirs` searches the listed directories and their subdirectories for
`partial(class Name { ... });` declarations. Pass `{ dirs: ["src", "lib"] }`
to override the directories for a compiler call. [Partial classes](docs/partial-classes.md)

```js
import { compileFile, transpileFile } from "jayesstorust";

const options = { packageJson: "./package.json" };
transpileFile("src/main.js", "temp/viewer-rust", options);
await compileFile("src/main.js", "temp/viewer-build", options);
```

Windows builds embed the icon. The Node.js compiler also returns a desktop launcher on Linux or an app bundle on macOS when an icon is configured. [Project settings and supported icon formats](docs/project-settings.md) · [Desktop icon outputs](docs/desktop-application-icons.md)

`console` defaults to `true` for Windows executables. [Windows console setting](docs/project-settings.md#windows-console)

The package version is appended to built artifact names by default,
as in `jayess_program-1.2.3.exe`. Set `"versionedArtifacts": false` inside
`jayess` to use the unversioned name.

For a shared library, set `"projectKind": "shared-library"` inside
`jayess`. Options passed directly to the file APIs take precedence.

Jayess applications can import `transpile`, `transpileFile`, and `compileFile` from this package as a native source library. [Jayess compiler library](docs/standalone-compiler.md)

From this checkout, use `npm test` for automated checks. The [manual feature projects](custom-test/README.md) generate Rust, compile it, verify the native exit code, and print the path to the generated Rust.

Use `npm run dev -- <entry-file> [project-directory]` to rebuild and restart a native app while editing. [Development mode](docs/dev-mode.md)

- [Jayess programming language brief](docs/jayess-programming-language-brief.md)
- [Jayess language design](Jayess.md)
- [Rust backend documentation](docs/overview.md)
- [Implementation checklist](checklist.md#pending-work)
