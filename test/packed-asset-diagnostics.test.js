import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { transpile, transpileFile } from "jayesstorust";
import { fixture } from "./helpers/fixture.js";

test("packed XML is dependency-free and unreachable assets are skipped", (t) => {
  const { entry, output, write } = fixture(t, `
    import { caption } from "./assets.js";
    function main() { const text = caption(); return 42; }
  `);
  write("assets.js", `
    import { packImage, packXml } from "jayess:canvas";
    export function caption() { return packXml("caption.XML"); }
    export function omitted() { return packImage("missing.png"); }
  `);
  write("caption.XML", "<caption>42</caption>");
  const project = transpileFile(entry, output);
  assert.doesNotMatch(readFileSync(project.manifestPath, "utf8"), /skia|roxmltree/u);
  const assets = readdirSync(dirname(project.entryPath)).filter((name) => name.startsWith("jayess_asset_"));
  assert.equal(assets.length, 1);
  assert.match(assets[0], /\.xml$/u);
  assert.throws(() => transpile('import { packXml } from "jayess:canvas"; packXml("caption.XML");'),
    /requires transpileFile/u);
});

test("diagnoses invalid packaged asset paths and XML encoding before emitting files", (t) => {
  for (const [call, message] of [
    ["packXml(path)", /require a string literal/u],
    ['packXml("malformed.xml")', /Cannot package XML 'malformed.xml'.*utf-8/iu],
    ['packImage("missing.png")', /Cannot package image 'missing.png'/u],
    ['packImage("icon.svg")', /supported raster extension/u],
    ['packImage("C:icon.bmp")', /require a relative path/u],
  ]) {
    const { entry, output, write } = fixture(t, `
      import { packXml, packImage } from "jayess:canvas";
      const path = "valid.xml";
      ${call};
    `);
    write("malformed.xml", Buffer.from([0xff]));
    assert.throws(() => transpileFile(entry, output), message);
    assert.equal(existsSync(output), false);
  }
});
