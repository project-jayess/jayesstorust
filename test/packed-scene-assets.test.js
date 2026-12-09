import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, renameSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

function files({ entryPath }) {
  const directory = dirname(entryPath);
  return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name))]);
}

test("packs source-relative XML and raster bytes once in both compiler modes", async (t) => {
  const probe = new URL("../custom-test/skia-packed-assets/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe));
  const { entry, output, write } = fixture(t, read("main.js"));
  const source = read("bundle/scene.js").toString().replace('packCanvasImage("./tile.ppm")', 'packCanvasImage("./copy.ppm")');
  write("bundle/scene.js", source);
  const xml = Buffer.concat([Buffer.from("\uFEFF"), read("bundle/scene.xml")]);
  const pixels = read("bundle/tile.ppm");
  const assets = [
    write("bundle/scene.xml", xml), write("bundle/tile.ppm", pixels), write("bundle/copy.ppm", pixels),
  ];
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const packed = files(generated).filter(([name]) => name.startsWith("jayess_asset_"));
  assert.deepEqual(new Map(packed.map(([name, bytes]) => [extname(name), bytes])),
    new Map([[".xml", xml], [".ppm", pixels]]));
  assert.equal(packed.length, 2);
  const rust = readFileSync(join(dirname(generated.entryPath), "jayess_module_1.rs"), "utf8");
  assert.match(rust, /include_str!\("jayess_asset_[a-f0-9]+\.xml"\)/u);
  assert.match(rust, /include_bytes!\("jayess_asset_[a-f0-9]+\.ppm"\)/u);

  await t.test("native rendering works after the original inputs are relocated", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(files(compiled), files(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    for (const asset of assets) renameSync(asset, `${asset}.original`);
    const cwd = dirname(write("runtime/.keep", ""));
    const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
