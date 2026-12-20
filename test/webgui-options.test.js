import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("WebGUI launch overloads share the window options", (t) => {
  const { entry, output, write } = fixture(t, `
    import { load, loadDir, open } from "jayess:webgui";
    function main() {
      const options = { title: "Tool", width: 420, height: 260, x: -35, y: 85,
        opacity: 0.8, alwaysOnTop: true, frame: false, resizable: false,
        minimizable: false, maximizable: false, closable: true };
      open("http://localhost:3000", options);
      load("<p>Inline</p>", options);
      load("./site/index.html", ["./site/style.css"], options);
      loadDir("./site", options);
      loadDir("index.html", "./site", options);
      return 0;
    }
  `);
  write("site/index.html", "<p>Packaged</p>");
  write("site/style.css", "html { color: navy; }");
  const { entryPath, manifestPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /jayess_webgui::open\(/u);
  assert.match(rust, /jayess_webgui::load_html\(/u);
  assert.equal([...rust.matchAll(/jayess_webgui::load_bundle\(/gu)].length, 3);
  assert.match(readFileSync(manifestPath, "utf8"), /jayess_webgui_win32 = /u);
  assert.equal(existsSync(join(output, "target")), false);
});

test("WebGUI reports a bad window option at the call", (t) => {
  const { entry, output } = fixture(t, `
    import { load } from "jayess:webgui";
    function main() { load("<p>Inline</p>", { alwaysOnTop: "yes" }); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output), /alwaysOnTop.*boolean/u);
  assert.equal(existsSync(output), false);
});
