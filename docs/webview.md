# Native WebView

Use `jayess:webgui` to open a window with a browser in a single call.
[WebGUI](webgui.md)

`jayess:webview` embeds a browser in a `jayess:window` window. It uses
WebView2 on Windows, WKWebView on macOS, and WebKitGTK on Linux X11. The Cargo
project includes the browser adapter when the program uses it.
[Wry platform requirements](https://docs.rs/wry/0.58.2/wry/#platform-considerations)

```js
import * as webview from "jayess:webview";
import * as window from "jayess:window";

function main() {
  const host = window.create({ title: "Documentation", width: 640, height: 440 });
  const page = webview.create(host, "docs", {
    "index.html": webview.packAsset("./pages/index.html"),
    "assets/site.css": webview.packAsset("./pages/site.css")
  });
  webview.loadPage(page, "index.html");
  window.run(host);
  return 0;
}
```

## Load content

- `loadHtml(page, html)` opens an HTML string.
- `loadPage(page, path)` opens packaged HTML. Map each virtual URL path to a
  `packAsset` call with a source-relative file literal. Use relative links
  in the page to load bundled scripts, CSS, images, and fonts.
- `loadUrl(page, url)` opens an HTTP or HTTPS URL.
- `evaluateScript(page, script)` runs application-supplied JavaScript in the
  loaded page.

Packaged files use a separate origin for each browser and respond to GET
and HEAD. New window requests are denied.

## Placement and events

Use a unique browser ID within each native window. The browser fills its
parent by default and follows its visibility. Call
`setBounds(page, x, y, width, height)` to use a fixed rectangle in physical
pixels. The window event pump applies the request. `bounds(page)` reports
the applied rectangle. `focus(page)` moves focus into the browser and
`focusParent(page)` returns it to the window.

Call `pollEvents(page)` after pumping the window to read `{ type, url, detail }`
records. Types include `navigation`, `loadStart`, `load`, `blocked`, and
`error`. Use `close(page)` to release a browser while keeping its parent open.
Closing the window releases its browser children.

Run `node custom-test/webview/run.js` to build and run the native browser probe.
It checks parent-sized and fixed bounds, focus, packaged CSS and JavaScript,
form submission, localhost navigation, and cleanup. Run the executable in
`custom-test/webview/dist/` to interact with the packaged page.
[Probe source](../custom-test/webview/src/main.js)
