# Chromium windows with `jayess:cef`

`jayess:cef` runs packaged Chromium in a native window. It uses the same
launch calls and [window options](webgui-window-options.md) as `jayess:webgui`.

```js
import { loadDir } from "jayess:cef";

function main() {
  const window = loadDir("./site", { title: "My app", width: 640, height: 420 });
  window.onRequest((job, name) => {
    if (job === "greet") { return `Hello, ${name}!`; }
    return "Unknown request.";
  });
  window.run(`document.title = "Ready";`);
  return 0;
}
```

In the bundled page, `await window.jayess.request("greet", "Victor")`
returns `Hello, Victor!`. The request bridge follows the top-level page's
original origin. [Requests and replies](webgui-requests.md)

| Call | Page source |
| --- | --- |
| `open(url, options?)` | HTTP or HTTPS, including a local server. |
| `load(html, options?)` | An HTML string with inline CSS and scripts. |
| `load(filepath, assets, options?)` | A packaged HTML file and explicit asset paths. |
| `loadDir(dirpath, options?)` | The root `index.html` and the directory's assets. |
| `loadDir(filepath, dirpath, options?)` | A selected HTML file and the directory's assets. |

Use `window.attachRenderer()` to place a Chromium UI panel beside a native GPU
viewport. [Native GPU rendering](browser-gpu.md)

## Build and distribute

`transpileFile()` writes Rust, a Cargo manifest, and packaged site assets.
The Cargo build fetches CEF for the target. Windows and Linux builds stage
the browser libraries, data, and `locales` beside the executable. Windows
also ships a matching client DLL for the Chromium sandbox.
[Windows packaging](cef-windows.md)

On macOS, `compileFile()` assembles an app bundle with the framework and
helper applications. [macOS packaging](cef-macos.md)

Set `CEF_PATH` to reuse an existing compatible CEF download across builds.
[CEF Rust build requirements](https://github.com/tauri-apps/cef-rs#usage)

Use Windows MSVC, Linux with X11 (including XWayland), or macOS. Native
builds use a C++ toolchain, CMake, and Ninja. Use a short output path on Windows to stay
within MSVC's build path limits. Set `JAYESS_CEF_SOFTWARE=1` at app launch to
use software rendering if the graphics driver fails.

Windows builds and page-to-native requests were verified with both compiler
paths. The verification checks the Chromium renderers' Windows integrity levels.
The Linux demo was built from generated Rust and verified on Xvfb with software
rendering. It completed a request from the bundled page and shut down cleanly.
On Linux, CEF's default message pump handles X11 events and the native host
window stays open until Chromium closes its child window.

Run `node custom-test/cef/run.js` to build a demo. Enter a name and click
**Send native request** to see the reply. Close the window to save the
build in `custom-test/cef/dist/`. Pass `--verify`
to exercise the bundled app and close the window automatically.
[Demo source](../custom-test/cef/src/main.js)
