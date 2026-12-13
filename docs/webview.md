# JSX WebView

Create a browser with `jayess:webview` and place it in a scene with
`WebView` from `@jayess/gui/webview`. Browser support adds a Cargo
dependency only when the project uses it. Windows uses WebView2, macOS
uses WKWebView, and Linux uses WebKitGTK in an X11 window.
[Wry platform requirements](https://docs.rs/wry/0.58.2/wry/#platform-considerations)

```jsx
import * as canvas from "jayess:canvas";
import * as webview from "jayess:webview";
import * as window from "jayess:window";
import { WebView } from "@jayess/gui/webview";

function main() {
  const host = window.create({ title: "Documentation", width: 640, height: 440 });
  const page = webview.create(host, "docs", {
    "index.html": webview.packAsset("./pages/index.html"),
    "assets/site.css": webview.packAsset("./pages/site.css")
  });
  const surface = canvas.renderScene(<scene w="640" h="440">
    <WebView view={page} x={12} y={12} w={616} h={416}/>
  </scene>);
  webview.loadPage(page, "index.html");
  window.requestRender(host, surface);
  window.run(host);
  return 0;
}
```

## Load content

- `loadHtml(page, html)` opens a string. Relative URLs can refer to assets supplied to `create`.
- `loadPage(page, path)` opens a packaged HTML file. Map each virtual URL path to `packAsset` with a source-relative file literal. Use relative links from the HTML to load bundled scripts, CSS, images, and fonts.
- `loadUrl(page, url)` opens an HTTP or HTTPS URL. Forms and links on network pages use the browser's native navigation.

The browser supports page scripts, CSS, forms, links, and scrolling.
Packaged files use a separate origin for each browser and respond to GET
and HEAD. New window requests are denied. Use `evaluateScript` to run an
application-supplied script in the current page.

## Placement and events

Use a distinct browser ID per window. The JSX component reserves a
rectangle and the native child follows its layout and visibility. Native
browser content renders above the Skia surface. `bounds(page)` reports
its last placement in physical pixels. `focus(page)` moves focus into
the browser and `focusParent(page)` gives it back to the window.

Call `pollEvents(page)` after pumping the window to drain `{ type, url,
detail }` records. Event types include `navigation`, `loadStart`, `load`,
`blocked`, and `error`. Use `close(page)` to remove the child while leaving
the window open. Closing the window releases all of its browser children.

## Run the probe

Run `node custom-test/webview/run.js` to generate Rust, build, and run
the native browser probe. It checks a scaled layout, an inline link, a
packaged form with CSS and JavaScript, a localhost page, and cleanup.
Launch the executable in `custom-test/webview/dist/` without arguments
to interact with the packaged page. [Probe source](../custom-test/webview/src/main.js)
