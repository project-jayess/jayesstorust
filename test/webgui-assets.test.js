import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("WebGUI packages listed paths and recursive directory assets", (t) => {
  const { entry, output, write } = fixture(t, `
    import { load, loadDir } from "jayess:webgui";
    function main() {
      load("./dist/index.html", ["./dist/css/site.css"]);
      loadDir("./dist");
      const window = loadDir("pages/help.html", "./dist");
      window.run("document.title = 'Ready'");
      return 0;
    }
  `);
  write("dist/index.html", "<h1>Index</h1>");
  write("dist/pages/help.html", "<h1>Help</h1>");
  write("dist/css/site.css", "body { color: navy; }");
  write("dist/audio/theme.wav", "audio fixture");
  write("dist/data/settings.json", "{}");
  write("dist/opaque.custom", "generic asset");
  const { entryPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  assert.match(rust, /Some\("index.html"\)/u);
  assert.match(rust, /Some\("pages\/help.html"\)/u);
  assert.match(rust, /"css\/site\.css", \("text\/css", include_bytes!/u);
  assert.match(rust, /"audio\/theme\.wav", \("audio\/wav", include_bytes!/u);
  assert.match(rust, /"opaque\.custom", \("application\/octet-stream", include_bytes!/u);
  assert.equal(readdirSync(dirname(entryPath)).filter((name) => name.startsWith("jayess_asset_")).length, 6);
});

test("WebGUI bundles a directory with a missing default page", (t) => {
  const { entry, output, write } = fixture(t, `
    import { loadDir } from "jayess:webgui";
    function main() { loadDir("./dist"); return 0; }
  `);
  write("dist/site.css", "body {}");
  const { entryPath } = transpileFile(entry, output);
  assert.match(readFileSync(entryPath, "utf8"), /load_bundle_default\(\(None, vec!\[/u);
});

test("WebGUI rejects a named entry outside the packaged directory", (t) => {
  const { entry, output, write } = fixture(t, `
    import { loadDir } from "jayess:webgui";
    function main() { loadDir("../outside.html", "./dist"); return 0; }
  `);
  write("outside.html", "<p>Outside</p>");
  write("dist/index.html", "<p>Inside</p>");
  assert.throws(() => transpileFile(entry, output), /HTML file inside the packaged directory/u);
  assert.equal(existsSync(output), false);
});
