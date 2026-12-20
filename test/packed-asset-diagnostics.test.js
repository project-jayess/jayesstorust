import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("packaged web assets are resolved only for reachable functions", (t) => {
  const { entry, output, write } = fixture(t, `
    import { caption } from "./assets.js";
    function main() { const text = caption(); return 42; }
  `);
  write("assets.js", `
    import { packAsset } from "jayess:webview";
    export function caption() { return packAsset("caption.HTML"); }
    export function omitted() { return packAsset("missing.js"); }
  `);
  write("caption.HTML", "<p>42</p>");
  const project = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(project.manifestPath, "utf8"), /skia|roxmltree/u);
  const assets = readdirSync(dirname(project.entryPath)).filter((name) => name.startsWith("jayess_asset_"));
  assert.equal(assets.length, 1);
  assert.match(assets[0], /\.html$/u);
  assert.throws(() => transpile('import { packAsset } from "jayess:webview"; packAsset("caption.HTML");'),
    /requires transpileFile/u);
});

test("diagnoses invalid packaged web asset paths before emitting files", (t) => {
  for (const [call, message] of [
    ["packAsset(path)", /require a string literal/u],
    ['packAsset("missing.html")', /Cannot package web asset 'missing.html'/u],
    ['packAsset("data.bin")', /recognized web file extension/u],
    ['packAsset("C:icon.html")', /require a relative path/u],
  ]) {
    const { entry, output } = fixture(t, `
      import { packAsset } from "jayess:webview";
      const path = "valid.html";
      ${call};
    `);
    assert.throws(() => transpileFile(entry, output), message);
    assert.equal(existsSync(output), false);
  }
});
