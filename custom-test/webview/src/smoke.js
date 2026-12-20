import * as browser from "jayess:webview";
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

function checkLayout({ window: host, web }) {
  const width = window.width(host);
  const bounds = browser.bounds(web);
  if (bounds.x !== 0 || bounds.width !== width) {
    throw "WebView did not fill the host window";
  }
  if (!browser.focus(web) || !browser.focusParent(web)) { throw "WebView focus transfer failed"; }
  window.hide(host);
  window.pollEvents(host);
  if (browser.bounds(web).width !== 0 || browser.focus(web)) { throw "Hidden WebView kept its bounds or focus"; }
  window.show(host);
  window.pollEvents(host);
  if (browser.bounds(web).width === 0) { throw "WebView did not reappear"; }
  if (!browser.setBounds(web, 24, 48, width - 48, window.height(host) - 72)) { throw "WebView bounds were rejected"; }
  window.pollEvents(host);
  if (browser.bounds(web).x !== 24 || browser.bounds(web).width !== width - 48) { throw "WebView did not apply its bounds"; }
}

export function smoke({ window: host, web, url }) {
  browser.loadHtml(web, '<a id="open" href="home/index.html">Open the packaged page</a>');
  waitFor({ window: host, web, expected: "__jayess_inline__.html" });
  checkLayout({ window: host, web });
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
  print("WebView loaded inline HTML, a styled packaged form, and a URL in a native window.");
}
