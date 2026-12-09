import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("managed Sokol bindings share native window and canvas handles", async (t) => {
  const source = readFileSync(new URL("../custom-test/sokol-managed/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("draws through the shared canvas API in the native build", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(readFileSync(built.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], {
      encoding: "utf8", timeout: 15000, env: { ...process.env, JAYESS_SOKOL_WINDOW: "0" },
    });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
