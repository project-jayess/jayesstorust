import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["skia-image-codec", "round-trip PNG alpha and reject mismatched formats"],
  ["skia-image-netpbm", "round-trip ASCII PPM and PGM and reject invalid sample counts"],
  ["skia-image-bitmap-files", "round-trip BMP and TGA and respect the encoded pixel origin"],
  ["skia-image-webp", "round-trip lossless WebP with alpha and detect it from file contents"],
  ["skia-webp-animation", "round-trip animated WebP timing, frames, alpha, and loop counts"],
]) test(`Skia codecs ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
