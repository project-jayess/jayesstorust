import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/gpu-commands/src/", import.meta.url);
const read = (file) => readFileSync(new URL(file, probe), "utf8");

test("GPU command projects can validate resources headlessly in both compiler modes", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const file of ["frames.js", "resources.js", "drawing.js"]) write(file, read(file));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const manifest = readFileSync(generated.manifestPath, "utf8");
  assert.match(manifest, /wgpu.*"noop"/u);
  assert.doesNotMatch(manifest, /winit|softbuffer/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("validates frame lifecycle, uploads, shaders, and bindings", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 15000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
