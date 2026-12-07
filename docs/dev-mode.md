# Native development mode

Run the development runner from the repository root. For an interactive Skia example, use the existing window probe.

```powershell
npm.cmd run dev -- custom-test/skia-window-module/src/main.js custom-test/skia-window-module
```

For your own app, pass its Jayess entry file and optionally its project directory. Paths are relative to the shell's working directory. The project directory defaults to the current directory and becomes the native application's working directory.

The runner builds immediately, and rebuilds after project source or configuration files change. A successful build stops the previous process and starts the new one. A failed build prints the diagnostic and keeps the last working app running. Press Ctrl+C to stop. Restarting resets the application's runtime state.

Native builds and dev mode use the Rust toolchain you install on your machine. If the build cannot find Cargo or an active toolchain, it prints setup instructions. Install Rust, reopen your terminal, and check `cargo --version` and `rustc --version`. Transpile-only mode needs neither command. [Official Rust installation guide](https://rust-lang.org/tools/install/)

The runner watches common Jayess, JavaScript, Rust, XML, JSON, and Cargo files under the project directory. It skips dependency and generated-output directories, including `node_modules`, `target`, `temp`, and `dist`. Set the project directory to the common parent of the source files and local Rust dependencies you want it to track. Builds and the shared Cargo target cache live under `./temp/dev-*`.
