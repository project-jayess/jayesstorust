import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("WebGUI opens windows and emits the managed desktop loop", (t) => {
  const source = `
    import { open } from "jayess:webgui";
    function main() {
      const window = open("https://example.com");
      window.run("document.title = 'Loaded'");
      return 0;
    }
  `;
  const { entry, output } = fixture(t, source);
  const project = transpileFile(entry, output);
  assert.match(readFileSync(project.entryPath, "utf8"), /jayess_webgui::open_default\(/u);
  assert.match(readFileSync(project.entryPath, "utf8"), /jayess_browser_window::run_pending\(/u);
  assert.match(readFileSync(project.manifestPath, "utf8"), /jayess_wry = /u);
  assert.equal(existsSync(join(output, "target")), false);
  assert.throws(() => transpile(source), /requires transpileFile/u);
});

test("WebGUI loads inline HTML and can run scripts from a timer", (t) => {
  const { entry, output } = fixture(t, `
    import { load } from "jayess:webgui";
    import { setTimeout } from "jayess:timers";
    function main() {
      const window = load("<p>Hello</p>", { title: "Inline" });
      setTimeout((active) => active.run("document.title = 'Inline'"), 10, [window]);
      return 0;
    }
  `);
  assert.match(readFileSync(transpileFile(entry, output).entryPath, "utf8"), /jayess_webgui::load_html\(/u);
});

test("WebGUI diagnoses invalid window option types before writing Rust", (t) => {
  const { entry, output } = fixture(t, `
    import { open } from "jayess:webgui";
    function main() { open("https://example.com", { width: "wide" }); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output), /width.*number/u);
  assert.equal(existsSync(output), false);
});
