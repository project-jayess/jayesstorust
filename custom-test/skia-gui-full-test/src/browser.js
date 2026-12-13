import * as webview from "jayess:webview";
import * as canvas from "jayess:canvas";

export function createBrowser(host) {
  return webview.create(host, "embedded-browser", {
    "index.html": webview.packAsset("./web/index.html"),
    "page.css": webview.packAsset("./web/page.css"),
    "form.js": webview.packAsset("./web/form.js"),
    "result.html": webview.packAsset("./web/result.html"),
  });
}

export function enterBrowser(web, page) {
  if (page === "web") {
    if (!webview.loadPage(web, "index.html")) {
      throw "The packaged browser page could not be opened";
    }
  } else {
    webview.loadHtml(web, "<!doctype html><title>Browser idle</title>");
  }
}

export function browserCommand({ web, surface, state }) {
  const command = state.webCommand;
  state.webCommand = "";
  if (command === "inline") {
    webview.loadHtml(web, '<!doctype html><link rel="stylesheet" href="page.css"><main><h1>Inline HTML</h1><p>This page loaded a packaged style sheet.</p><a href="index.html">Open the packaged form</a></main>');
  } else if (command === "packaged") {
    enterBrowser(web, state.page);
  } else if (command === "url") {
    if (!webview.loadUrl(web, state.url)) { state.note = "Enter an HTTP or HTTPS URL"; }
  } else if (command === "focus") {
    state.note = webview.focus(web) ? "Keyboard focus moved into the browser" : "Show the browser before moving focus";
  } else if (command === "visibility") {
    state.webVisible = !state.webVisible;
    canvas.setAttribute(surface, webview.id(web), "visible", state.webVisible ? "true" : "false");
    state.note = state.webVisible ? "Browser visible" : "Browser hidden. Toggle to reveal it.";
  }
}
