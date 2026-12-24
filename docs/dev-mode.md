# Native development mode

Run the development runner from the repository root. It builds and runs native executables, including command-line programs, web servers, and desktop apps. This example launches a native window with a packaged WebView page.

```powershell
npm.cmd run dev -- custom-test/webview/src/main.js custom-test/webview
```

For your own app, pass its Jayess entry file and optionally its project directory. Paths are relative to the shell's working directory. The project directory defaults to the current directory and becomes the native application's working directory.

The runner builds immediately and rebuilds when a watched file is added, edited, or removed. A successful build stops the previous process and starts the new one. A failed build prints the diagnostic and keeps the last working app running. Press Ctrl+C to stop. Restarting resets the application's runtime state.

Native builds and dev mode use the Rust toolchain you install on your machine. If the build cannot find Cargo or an active toolchain, it prints setup instructions. Install Rust, reopen your terminal, and check `cargo --version` and `rustc --version`. Transpile-only mode needs neither command. [Official Rust installation guide](https://rust-lang.org/tools/install/)

## Watch directories

By default, the runner watches regular files under the project directory, including HTML, CSS, images, and files without an extension. It skips `.git`, `node_modules`, `target`, `temp`, `out`, `dist`, and `rust` directories. Builds and the shared Cargo target cache live under `./temp/dev-*`.

Set `jayess.watch` in the entry file's nearest `package.json` to limit the watch to specific directories. This example watches `src/` and skips `src/client/` and its descendants.

```json
{
  "jayess": {
    "watch": {
      "include": ["src"],
      "exclude": ["src/client"]
    }
  }
}
```

Paths in the manifest are relative to `package.json`. Paths passed with `--include` and `--exclude` are relative to the selected project directory. Choose a project directory that contains all configured paths.

```powershell
npm.cmd run dev -- app/src/main.js app --include src --exclude src/client
```

Repeat a flag to list several directories. Each flag replaces its matching manifest list when supplied. An omitted or empty `include` list watches the whole project. Excluded directories take precedence over included directories. The runner reads its watch settings at startup.
