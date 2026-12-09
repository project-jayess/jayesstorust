import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("compiles scene queries in both compiler modes", async (t) => {
  const probe = new URL("../custom-test/skia-scene-query/src/", import.meta.url);
  const read = (name) => readFileSync(new URL(name, probe), "utf8");
  const { entry, output, write } = fixture(t, read("main.js"));
  for (const filename of readdirSync(probe)) if (filename !== "main.js") write(filename, read(filename));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.ok(existsSync(join(dirname(generated.entryPath), "jayess_scene_query.rs")));

  await t.test("native queries use paint order, shape geometry, and the surface's updated layout", {
    skip: !cargoAvailable,
  }, async () => {
    const compiled = await compileFile(entry, output);
    const sources = ({ entryPath }) => {
      const directory = dirname(entryPath);
      return readdirSync(directory).sort().map((name) => [name, readFileSync(join(directory, name), "utf8")]);
    };
    assert.deepEqual(sources(compiled), sources(generated));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 15000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("diagnoses a nonnumeric hit coordinate during semantic analysis", (t) => {
  const { entry, output } = fixture(t, `
    import { create, hitElement } from "jayess:canvas";
    function main() { hitElement(create(10, 10), "1", 2); return 0; }
  `);
  assert.throws(() => transpileFile(entry, output), /hitElement.*number/u);
});
