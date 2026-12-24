# Project settings and executable icons

Store file-based compiler settings in the `jayess` object in the target
project's `package.json`. For an executable icon, set `jayess.icon`.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "icon": "assets/viewer.png",
    "dirs": ["src", "lib"]
  }
}
```

`transpileFile()` and `compileFile()` look for the nearest `package.json`
above the entry source. Pass `{ packageJson }` to select a specific file.
The option path resolves from the caller's working directory. File API
options supplied in the call override the corresponding manifest settings.
Manifest paths for `icon`, `dirs`, `cargoManifest`, and local `rustCrates` entries
resolve from the selected manifest's directory.

`dirs` recursively discovers `.js` declarations used to merge partial classes.
It accepts multiple directories and can be overridden per call. [Partial classes](partial-classes.md)

Set `jayess.watch.include` and `jayess.watch.exclude` to select which directories trigger dev-mode rebuilds. [Dev mode watch settings](dev-mode.md#watch-directories)

If discovery finds no `package.json` or the selected file is missing,
both APIs use compiler defaults and any options passed directly. Builds
use the unversioned Cargo artifact name when no package version is available.

```js
import { compileFile, transpileFile } from "jayesstorust";

const options = { packageJson: "./apps/viewer/package.json" };

transpileFile("apps/viewer/src/main.js", "temp/viewer-rust", options);
const built = await compileFile("apps/viewer/src/main.js", "temp/viewer-build", options);
console.log(built.executablePath);
```

Use the same options object when calling either file API from Jayess.
The Jayess library's `compileFile()` returns the build result synchronously.
Use `transpileFile()` for Rust generation that reads project settings.
[Standalone compiler options](standalone-project-options.md)

## Windows console

Set `jayess.console` to `false` to launch a Windows executable without an
attached console window. Keep the default `true` for command-line apps
that use a terminal.

```json
{
  "name": "viewer",
  "jayess": {
    "console": false
  }
}
```

Windows uses the executable's linked subsystem when starting the process.
Both compiler implementations emit the subsystem attribute in `main.rs`
for `transpileFile()` and link it into the executable via `compileFile()`.
The setting applies only to Windows executables.
[Rust executable subsystem](https://doc.rust-lang.org/reference/runtime.html#the-windows_subsystem-attribute)

Pass `{ console: true }` to either file API to override the manifest for
a build. Open the generated executable from Explorer to try the setting.

## Versioned artifact names

`compileFile()` adds the selected package's `version` to the executable or
shared-library name by default. The version follows a hyphen and comes
before the platform extension. Examples include
`jayess_program-1.2.3.exe` and `libjayess_program-1.2.3.so`.

The file API returns the versioned copy through `executablePath` or
`libraryPath`. Cargo's build files remain available for rebuilds and
linking. Packages without a version use the Cargo artifact name.

Set `jayess.versionedArtifacts` to `false` to use the unversioned name.

```json
{
  "name": "viewer",
  "version": "1.2.3",
  "jayess": {
    "versionedArtifacts": false
  }
}
```

## Shared-library settings

The Node.js compiler accepts its regular file API options inside `jayess`.
For example, this package builds a shared library and declares the
native parameter types for its exported `sum` function.

```json
{
  "name": "math-library",
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": {
      "sum": ["number", "number"]
    }
  }
}
```

`transpileFile()` generates the C header. `compileFile()` also builds
the library and reports `libraryPath`. File project settings also accept
`exportReturns`, `cargoManifest`, `rustCrates`, and `filename` under `jayess`.
Run `node custom-test/shared-library/run.js` for a complete example.
[Native interop](native-interop.md)

The standalone compiler uses the same settings for icons, versions, and
Cargo dependencies. It also accepts `projectKind: "shared-library"` for
scalar C exports. [Standalone shared libraries](standalone-shared-library.md) · [Standalone Cargo dependencies](standalone-cargo.md)

Packages with a `jayess` settings object can use `exports` or `main`
to declare their source entry. A top-level `jayess` string still works
as a source entry. Earlier `jayessApp.icon` settings also resolve.

## Icon formats and targets

The icon is a relative file path inside the selected package. Both file
APIs copy it into the generated executable project. Include the asset in
your package's `files` list when publishing the source for others to build.

| Input | Windows executable |
| --- | --- |
| ICO | Embeds the supplied frames |
| PNG, JPEG, BMP, GIF, WebP, TIFF, TGA, and PNM | Decodes the raster during Cargo build and generates icon frames from 16 to 256 pixels |

Raster conversion preserves the aspect ratio and adds transparent
padding as needed. It uses the Rust `image` crate as a Cargo build
dependency. The build script links an MSVC resource file or a COFF resource
object for Windows GNU based on Cargo's target configuration. The icon
build uses the same decoded frames for both targets. [Image codecs](https://docs.rs/image/0.25.10/image/codecs/) · [Cargo build scripts](https://doc.rust-lang.org/cargo/reference/build-scripts.html) · [PE resource format](https://learn.microsoft.com/en-us/windows/win32/debug/pe-format#the-rsrc-section)

On Linux and macOS, the generated Cargo build script converts the staged
image to a desktop icon. The Node.js `compileFile` API also assembles the
launcher or bundle next to the generated project. `transpileFile` writes
the image and the Rust build script for later compilation.
[Desktop launcher and bundle outputs](desktop-application-icons.md)

Run `node custom-test/application-icon/run.js` to generate the example
project, build it, and print the executable path.
