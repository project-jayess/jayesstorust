import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("CEF reuses the browser API and packages sites during source generation", (t) => {
  const source = `
    import { load, loadDir, open } from "jayess:cef";
    function main() {
      const settings = { title: "Chromium", width: 640, height: 420 };
      open("http://localhost:3000", settings);
      load("<p>Inline</p>", settings);
      load("./site/index.html", ["./site/app.js"], settings);
      loadDir("./site", settings);
      const view = loadDir("index.html", "./site", settings);
      view.onRequest((job, payload) => payload);
      view.run("document.title = 'Ready'");
      return 0;
    }
  `;
  const { entry, output, write } = fixture(t, source);
  write("site/index.html", "<script src=app.js></script>");
  write("site/app.js", "document.title = 'Packaged';");
  const { entryPath, manifestPath } = transpileFile(entry, output);
  const rust = readFileSync(entryPath, "utf8");
  const manifest = readFileSync(manifestPath, "utf8");
  assert.match(rust, /jayess_cef::open\(/u);
  assert.match(rust, /jayess_cef::load_html\(/u);
  assert.equal([...rust.matchAll(/jayess_cef::load_bundle\(/gu)].length, 3);
  assert.match(rust, /jayess_cef_process::subprocess\(\)/u);
  assert.match(rust, /"app\.js", \("text\/javascript", include_bytes!/u);
  assert.match(manifest, /jayess_cef_native = /u);
  assert.match(manifest, /\[lib\]\npath = "src\/main.rs"\ncrate-type = \["cdylib"\]/u);
  assert.match(readFileSync(join(output, "src", "jayess_native_build.rs"), "utf8"), /DEP_CEF_DLL_WRAPPER_CEF_DIR/u);
  const bootstrap = readFileSync(join(output, "src", "jayess_cef_bootstrap.rs"), "utf8");
  assert.match(bootstrap, /extern "C" fn RunConsoleMain/u);
  assert.match(bootstrap, /extern "C" fn RunWinMain/u);
  assert.doesNotMatch(manifest, /jayess_wry|jayess_webview_gtk/u);
  assert.equal(existsSync(join(output, "target")), false);
  assert.throws(() => transpile(source), /requires transpileFile/u);
});
