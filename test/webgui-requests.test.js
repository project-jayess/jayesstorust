import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("WebGUI emits native requests and allows a handler to run page JavaScript", (t) => {
  const { entry, output } = fixture(t, `
    import { load } from "jayess:webgui";
    function main() {
      const window = load("<p>Test</p>");
      window.onRequest((job, payload) => {
        window.run("document.title = 'Job received'");
        return \`\${job}: \${payload}\`;
      });
      return 0;
    }
  `);
  const { entryPath, manifestPath } = transpileFile(entry, output);
  assert.match(readFileSync(entryPath, "utf8"), /mod jayess_webview_ipc;/u);
  assert.match(readFileSync(manifestPath, "utf8"), /jayess_webview_json = /u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("WebGUI diagnoses request handlers that return the wrong type", (t) => {
  const { entry, output } = fixture(t, `
    import { load } from "jayess:webgui";
    function main() {
      const window = load("<p>Test</p>");
      window.onRequest((job, payload) => 1);
      return 0;
    }
  `);
  assert.throws(() => transpileFile(entry, output), /string/u);
  assert.equal(existsSync(output), false);
});
