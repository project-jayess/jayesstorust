import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("emits the raw Sokol SDK and license with an opt-in Cargo build script", async (t) => {
  const probe = new URL("../custom-test/sokol-raw/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const files = dirname(generated.entryPath);
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.match(manifest, /^\[build-dependencies\]/mu);
  assert.doesNotMatch(manifest, /skia|wgpu|winit/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const vendor = new URL("../src/rust/vendor/sokol/", import.meta.url);
  assert.deepEqual(readFileSync(join(files, "jayess_sokol_gfx.h")), readFileSync(new URL("sokol_gfx.h", vendor)));
  assert.deepEqual(readFileSync(join(files, "jayess_sokol_LICENSE")), readFileSync(new URL("LICENSE", vendor)));

  await t.test("runs SDK initialization, a pass, and buffer teardown", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const result = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr || result.stdout);
    assert.equal(result.stdout.trim(), "42");
  });
});
