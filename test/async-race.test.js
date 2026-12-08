import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("race diagnoses invalid input shapes before emission", () => {
  const source = (input) => `
    import { race, resolved } from "jayess:async";
    function main() { race(${input}); return 0; }
  `;
  assert.throws(() => transpile(source("[]")), /async\.race requires at least one task/u);
  assert.throws(() => transpile(source("[resolved(1), null]")), /async\.race requires an async task in every slot/u);
  assert.throws(() => transpile(source("resolved(1)")), /async\.race requires a fixed array or immutable sequence/u);
});

test("worker races preserve completion order, one-shot aliases, and rejection", async (t) => {
  const source = readFileSync(new URL("../custom-test/async-race/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("the same project compiles and runs", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
