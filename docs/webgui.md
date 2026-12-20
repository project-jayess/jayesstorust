# WebGUI

`jayess:webgui` creates a native window filled by a browser. Every launch
call returns a handle. Call `window.run(script)` to queue JavaScript for
the next ready page. The method returns `true` when it accepts the script
and `false` after the window closes.

```js
import { open } from "jayess:webgui";

function main() {
  const window = open("http://localhost:3000");
  window.run(`document.title = "Jayess desktop";`);
  return 0;
}
```

WebGUI keeps processing window events after `main()` returns. The
executable exits with the returned status after all WebGUI windows close.
`run()` sends JavaScript from Jayess to the page and can also be called
from a native timer or callback. Use `window.onRequest(handler)` and
the page's `window.jayess.request(job, payload)` for a native job with a
reply. [Requests and replies](webgui-requests.md)

| Call | Page source |
| --- | --- |
| `open(url, options?)` | An HTTP or HTTPS URL, including a local server. |
| `load(html, options?)` | An HTML string with inline CSS and scripts. |
| `load(filepath, assets, options?)` | An HTML file with an array of asset paths. |
| `loadDir(dirpath, options?)` | The root `index.html` and every regular file in the directory. |
| `loadDir(filepath, dirpath, options?)` | A chosen HTML file and every regular file in the directory. |

Every call accepts [window options](webgui-window-options.md) for the title,
size, position, opacity, always-on-top placement, and title-bar controls.
Use [`jayess:cef`](cef.md) to build an app that carries its own Chromium runtime.

Use `window.attachRenderer()` to place an HTML panel beside a native GPU
viewport in the same window. [Native GPU rendering](browser-gpu.md)

## Pack local pages

Use source-relative string literals for file and directory paths. With
`load(filepath, assets)`, list the additional files in a literal array.
The compiler preserves the paths between the page and its assets.

```js
import { load, loadDir } from "jayess:webgui";

function main() {
  const first = load("./site/index.html", ["./site/style.css", "./site/app.js"]);
  const second = loadDir("pages/help.html", "./dist", { title: "Help" });
  first.run(`document.title = "My app";`);
  second.run(`document.title = "Help";`);
  return 0;
}
```

The two-argument directory form accepts an entry path relative to the
directory or a source-relative path inside it. `loadDir("./dist")` shows
an error page that says `index.html is missing` when the directory has
no root index. Directory packaging preserves subdirectories, includes
files of any extension, and diagnoses linked or special filesystem entries.

The generated Rust project contains the assets, and compilation embeds
them in the executable. The browser serves relative CSS, scripts, images,
JSON, audio, and video from the bundle. Unknown file types use
`application/octet-stream`. [File APIs](generated-project-layout.md) · [Native WebView](webview.md)

Run `node custom-test/webgui/run.js` to build and open the demo. It uses
`loadDir("./site")` to bundle its HTML, stylesheet, and browser script.
Enter a name and choose **Send native request** to see the greeting and
request count from Jayess. Close the window to save the executable in
`custom-test/webgui/dist/`. [Jayess entry](../custom-test/webgui/src/main.js) · [Browser script](../custom-test/webgui/src/site/app.js)
