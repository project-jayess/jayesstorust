import * as browser from "jayess:webview";
import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { includes } from "jayess:string";
import { print } from "jayess:console";
import { millis } from "jayess:time";

function waitFor({ window: host, web, expected }) {
  const deadline = millis() + 10000;
  while (millis() < deadline) {
    window.waitEvent(host, 25);
    for (const event of browser.pollEvents(web)) {
      if (event.type === "error") { throw event.detail; }
      if (event.type === "load" && includes(event.url, expected)) { return; }
    }
  }
  throw `WebView did not finish loading ${expected}`;
}

function checkLayout({ window: host, web, surface }) {
  const width = window.width(host);
  const bounds = browser.bounds(web);
  if (bounds.x < width * 0.028 || bounds.x > width * 0.033
      || bounds.width < width * 0.93 || bounds.width > width * 0.95) {
    throw "WebView bounds did not follow the scaled scene";
  }
  if (!browser.focus(web) || !browser.focusParent(web)) { throw "WebView focus transfer failed"; }
  canvas.setAttribute(surface, "page", "visible", "false");
  window.requestRender(host, surface);
  window.pollEvents(host);
  if (browser.bounds(web).width !== 0 || browser.focus(web)) { throw "Hidden WebView kept its bounds or focus"; }
  canvas.setAttribute(surface, "page", "visible", "true");
  window.requestRender(host, surface);
  window.pollEvents(host);
  if (browser.bounds(web).width === 0) { throw "WebView did not reappear"; }
  canvas.setAttribute(surface, "page", "x", "30");
  window.requestRender(host, surface);
  window.pollEvents(host);
  if (browser.bounds(web).x <= bounds.x) { throw "WebView did not follow the scene update"; }
}

export function smoke({ window: host, web, surface, url }) {
  browser.loadHtml(web, '<a id="open" href="home/index.html">Open the packaged page</a>');
  waitFor({ window: host, web, expected: "__jayess_inline__.html" });
  checkLayout({ window: host, web, surface });
  browser.evaluateScript(web, "document.querySelector('#open').click()");
  waitFor({ window: host, web, expected: "/home/index.html" });
  browser.evaluateScript(web, "document.querySelector('#name').value = 'Jayess'; document.querySelector('button').click()");
  waitFor({ window: host, web, expected: "/received.html?name=Jayess" });
  browser.loadPage(web, "home/index.html");
  waitFor({ window: host, web, expected: "/home/index.html" });
  browser.loadUrl(web, url);
  waitFor({ window: host, web, expected: url });
  const extra = browser.create(host, "temporary-page");
  browser.close(extra);
  if (browser.loadHtml(extra, "<p>Closed</p>")) { throw "Explicit WebView close retained the browser"; }
  window.close(host);
  if (browser.loadUrl(web, url)) { throw "A closed window retained its WebView"; }
  print("WebView loaded inline HTML, a styled packaged form, and a localhost URL.");
}
