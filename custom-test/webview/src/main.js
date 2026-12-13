import * as canvas from "jayess:canvas";
import * as browser from "jayess:webview";
import * as window from "jayess:window";
import { argv } from "jayess:process";
import { get, mutable, push } from "jayess:array";
import { WebView } from "@jayess/gui/webview";
import { smoke } from "./smoke.js";

function main() {
  const args = mutable([""]);
  for (const arg of argv()) { push(args, arg); }
  const url = get(args, 2) ?? "";
  const view = window.create({ title: "Jayess WebView", width: 780, height: 510 });
  const web = browser.create(view, "page", {
    "home/index.html": browser.packAsset("./page/index.html"),
    "home/layout.css": browser.packAsset("./page/layout.css"),
    "home/editor.js": browser.packAsset("./page/editor.js"),
    "received.html": browser.packAsset("./page/received.html"),
  });
  const surface = canvas.renderScene(<scene w="390" h="255" background="#e8f1f8">
    <text x="12" y="5" w="360" h="20" font-color="#254765">Jayess WebView</text>
    <WebView view={web} x={12} y={27} w={366} h={216}/>
  </scene>);
  window.show(view);
  window.requestRender(view, surface);
  if (url !== "") { smoke({ window: view, web, surface, url }); }
  else {
    if (!browser.loadPage(web, "home/index.html")) { throw "Could not open packaged page"; }
    window.run(view);
  }
  return 42;
}
