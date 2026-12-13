# Desktop launchers and bundle icons

Set `jayess.icon` to an image in the target project's package. The
generated Cargo build script converts supported raster formats to the
icon for Cargo's target OS. PNG and ICNS frames preserve the image's
aspect ratio and use transparent padding.
[Project package settings](project-settings.md#icon-formats-and-targets)

| Cargo target | `compileFile` result |
| --- | --- |
| Windows | `executablePath` points to the binary with its embedded icon. |
| Linux | `desktopPath` points to a launcher. `iconPath` points to its PNG. |
| macOS | `bundlePath` points to the `.app` bundle. `iconPath` points to its ICNS resource. |

`executablePath` continues to point to the compiled binary. Launcher
and bundle names follow the executable name, including its package
version suffix when enabled.

The Linux launcher uses absolute paths to the compiled binary and PNG.
Keep the build output in place when launching it or adjust the paths
after moving it. The macOS bundle contains its executable in
`Contents/MacOS` and its icon in `Contents/Resources`.
[Desktop entry specification](https://specifications.freedesktop.org/desktop-entry/latest/recognized-keys.html) · [Apple bundle layout](https://developer.apple.com/documentation/bundleresources/placing-content-in-a-bundle)

Run `node custom-test/application-icon/run.js` to generate the project
and print its native artifact paths. The standalone compiler library
returns `bundlePath`, `desktopPath`, and `iconPath` with `null` when an
artifact is absent. Run `node custom-test/standalone-desktop-icon/run.js`
to exercise its launcher assembly with a sample output directory.
[Standalone compiler library](standalone-compiler.md)

Run `node custom-test/application-icon/launch.js` to open the generated
bundle or launcher with the host command and verify that the application
writes a marker. [Native desktop verification](native-desktop-verification.md)
