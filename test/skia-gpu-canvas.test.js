import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

function generatedSources(project) {
  const directory = dirname(project.entryPath);
  return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name), "utf8")]);
}

test("ordinary Skia canvases can report their backend with raster dependencies", (t) => {
  const { entry, output, write } = fixture(t, `
    import { createRaster } from "./canvases.js";
    import { backend } from "jayess:gpu";
    function main() { return backend(createRaster()) === "software" ? 42 : 1; }
  `);
  write("canvases.js", `
    import { create } from "jayess:canvas";
    import { createCanvas } from "jayess:gpu";
    export function createRaster() { return create(1, 1); }
    export function createAccelerated() { return createCanvas(1, 1); }
  `);
  const project = transpileFile(entry, output);
  const manifest = readFileSync(project.manifestPath, "utf8");
  assert.match(manifest, /skia-safe/u);
  assert.doesNotMatch(manifest, /d3d|cfg\(windows\)/u);
  assert.equal(existsSync(join(dirname(project.entryPath), "jayess_skia_gpu.rs")), false);
});

test("GPU canvas projects select a backend and share the ordinary Skia image API", async (t) => {
  const probe = new URL("../custom-test/skia-gpu-canvas/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.match(manifest, /\[target\."cfg\(windows\)"\.dependencies\]\nskia_safe = \{[^\n]*features = \["d3d"\]/u);

  await t.test("draws and reads pixels through automatic selection and forced software fallback", {
    skip: !cargoAvailable,
  }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(generatedSources(compiled), generatedSources(generated));
    assert.equal(readFileSync(compiled.manifestPath, "utf8"), manifest);
    for (const disable of ["0", "1"]) {
      const run = spawnSync(compiled.executablePath, [], {
        encoding: "utf8", timeout: 15000, env: { ...process.env, JAYESS_DISABLE_GPU: disable },
      });
      assert.ifError(run.error);
      assert.equal(run.status, 42, run.stderr || run.stdout);
      const [backend, value] = run.stdout.trim().split(/\r?\n/u);
      if (disable === "1" || process.platform !== "win32") assert.equal(backend, "software");
      else assert.match(backend, /^(?:software|direct3d12)$/u);
      assert.equal(value, "42");
    }
  });
});
