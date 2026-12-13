import * as webview from "jayess:webview";
import * as window from "jayess:window";
import { includes } from "jayess:string";
import { millis } from "jayess:time";
import { print } from "jayess:console";
import { updatePage } from "./app-state.js";
import { click } from "./smoke-input.js";

function loaded({ host, web, expected }) {
  const deadline = millis() + 12000;
  while (millis() < deadline) {
    if (window.shouldClose(host)) { throw "Window closed during the WebView check"; }
    window.waitEvent(host, 25);
    for (const event of webview.pollEvents(web)) {
      if (event.type === "error") { throw event.detail; }
      if (includes(event.url, "check=form-failed")) {
        throw `Browser fixture reported failure at ${event.url}`;
      }
      if (event.type === "load" && includes(event.url, expected)) { return; }
    }
  }
  throw `WebView did not finish loading ${expected}`;
}

function checkMount({ host, web, visible }) {
  const deadline = millis() + 4000;
  while (millis() < deadline) {
    window.waitEvent(host, 25);
    const width = webview.bounds(web).width;
    if (!visible && width === 0) { return; }
    if (visible && width > window.width(host) * 0.92 && width < window.width(host) * 0.95) { return; }
  }
  throw "WebView did not follow the scaled scene placement";
}

export function smokeBrowser(app, url) {
  const { host, surface, web } = app;
  click(surface, "tab-web");
  updatePage(app);
  loaded({ host, web, expected: "/index.html" });
  checkMount({ host, web, visible: true });
  if (!webview.focus(web) || !webview.focusParent(web)) { throw "Browser focus transfer failed"; }
  click(surface, "toggle-browser");
  updatePage(app);
  checkMount({ host, web, visible: false });
  click(surface, "toggle-browser");
  updatePage(app);
  checkMount({ host, web, visible: true });
  click(surface, "inline-page");
  updatePage(app);
  loaded({ host, web, expected: "__jayess_inline__.html" });
  if (!webview.evaluateScript(web, "document.querySelector('a').click()")) { throw "Inline script could not run"; }
  loaded({ host, web, expected: "/index.html" });
  if (!webview.evaluateScript(web, "window.verifyForm()")) { throw "Packaged form check could not run"; }
  loaded({ host, web, expected: "/result.html?name=Jayess&check=form" });
  if (url !== "") {
    if (!webview.loadUrl(web, url)) { throw "Local HTTP fixture could not be opened"; }
    loaded({ host, web, expected: url });
    print("WebView local HTTP navigation passed");
  }
  click(surface, "tab-controls");
  updatePage(app);
  checkMount({ host, web, visible: false });
  webview.close(web);
  if (webview.loadHtml(web, "<p>Closed</p>")) { throw "The closed browser accepted another page"; }
  print("WebView layout, focus, HTML, CSS, JavaScript, form, and cleanup passed");
}
