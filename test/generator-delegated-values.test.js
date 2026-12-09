import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const read = (name) => readFileSync(new URL(`../custom-test/generator-delegated-values/src/${name}`, import.meta.url), "utf8");

test("delegated expressions share the suspension path with arguments, branches, and loop tests", async (t) => {
  const { entry, output, write } = fixture(t, read("main.js"));
  write("expressions.js", read("expressions.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native delegation resumes after completion", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.deepEqual(readFileSync(built.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(built.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
