import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const probe = new URL("../custom-test/scene-event-dispatch/src/", import.meta.url);
const read = (name) => readFileSync(new URL(name, probe), "utf8");

test("scene dispatch preserves pointer state and repaints listener changes", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  write("scene.js", read("scene.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.doesNotMatch(readFileSync(generated.manifestPath, "utf8"), /winit/u);

  await t.test("native scene dispatch routes pointer transitions and releases listener borrows", {
    skip: !cargoAvailable,
  }, async () => {
    const compiled = await compileFile(entry, output);
    for (const file of readdirSync(dirname(generated.entryPath))) {
      assert.deepEqual(readFileSync(join(dirname(compiled.entryPath), file)),
        readFileSync(join(dirname(generated.entryPath), file)));
    }
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("accepts a typed window event and emits deferred presentation", (t) => {
  const { entry, output, write } = fixture(t, read("desktop.js"));
  write("scene.js", read("scene.js"));
  const generated = transpileFile(entry, output);
  const source = readFileSync(generated.entryPath, "utf8");
  assert.match(source, /jayess_scene_dispatch::dispatch/u);
  assert.match(source, /jayess_window::request_render/u);
});
