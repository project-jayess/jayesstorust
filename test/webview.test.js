import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { stageWebView } from "../custom-test/webview/stage.js";
import { fixture } from "./helpers/fixture.js";

test("WebView packages relative browser assets only in projects that use it", (t) => {
  const { entry, output, write } = fixture(t, `
    import { create } from "jayess:window";
    function main() {
      create({ title: "Ordinary window", width: 320, height: 240 });
      return 0;
    }
  `);
  const plain = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(plain.manifestPath, "utf8"), /wry|webkit2gtk/u);

  const browserSource = stageWebView(join(dirname(output), "webview"));
  const emitted = transpileFile(browserSource, join(dirname(output), "browser-rust"));
  assert.match(readFileSync(emitted.manifestPath, "utf8"), /jayess_wry = \{/u);
  assert.equal(existsSync(join(dirname(emitted.manifestPath), "target")), false);
  const assets = readdirSync(dirname(emitted.entryPath)).filter((name) => name.startsWith("jayess_asset_"));
  assert.deepEqual(assets.map((file) => file.slice(file.lastIndexOf("."))).sort(), [".css", ".html", ".html", ".js"]);

  const unsupported = write("unsupported.js", 'import { packAsset } from "jayess:webview"; function main() { packAsset("private.bin"); return 0; }');
  assert.throws(() => transpileFile(unsupported, join(dirname(output), "unsupported")), /recognized web file extension/u);
});
