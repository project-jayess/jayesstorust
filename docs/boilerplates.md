# Jayess starter projects

Copy a starter directory into its own project and edit its `package.json`. Each starter includes the source, project settings, and instructions it needs to work independently.

| Starter | What it runs |
| --- | --- |
| [Web server](../boilerplates/webserver/README.md) | A native `jayess:express` server with a health route and JSON request body example |
| [WebGUI](../boilerplates/webgui/README.md) | A desktop window with a bundled page in the system WebView |
| [CEF](../boilerplates/cef/README.md) | The same page and native request handler in bundled Chromium |
| [npm package](../boilerplates/package/README.md) | A Jayess source library that apps can install and import |

From an app starter, run the Jayess CLI to build a native executable. It uses Node.js 22 or newer and a Rust toolchain with Cargo. CEF has additional native build dependencies. [Jayess CLI](https://github.com/project-jayess/jayess#readme) · [CEF build and distribution](cef.md#build-and-distribute)

```sh
npx jayess@latest src/main.js --out-dir dist/app
```

Open the executable printed by the compiler. Choose a new or empty output directory for each build.

To generate a Cargo project without compiling, use `transpilejs` with Node.js 20 or newer. The `jayess` CLI also supports `--emit-rust`. [transpilejs CLI](https://github.com/project-jayess/transpilejs#readme) · [Jayess CLI options](https://github.com/project-jayess/jayess#readme)

```sh
npx transpilejs@latest src/main.js --out-dir temp/rust
```

You can also pass `src/main.js` and your chosen output directory to `transpileFile()` or `compileFile()` from `jayesstorust`. [Compiler APIs](../README.md#workflows) · [Native compiler library](standalone-compiler.md)

For the package starter, use `npm pack --dry-run` to inspect the package and `npm pack` to create a test tarball. Install that tarball in a Jayess app before publishing. [Package exports](npm-package-exports.md)
