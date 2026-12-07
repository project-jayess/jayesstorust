import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = (name) => readFileSync(new URL(`../custom-test/recursive-namespace-evidence/src/${name}`, import.meta.url), "utf8");

test("inferred namespace reads respect local bindings", (t) => {
  const { entry, output, write } = fixture(t, source("main.js").replace("buildLocal({ label: 23 }", "buildLocal({ other: 23 }"));
  write("defaults.js", source("defaults.js"));
  assert.throws(() => transpileFile(entry, output), /Unknown object field 'label'/u);
});

test("namespace export types seed recursive results while reads stay live", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, source("main.js"));
  write("defaults.js", source("defaults.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  for (const file of readdirSync(dirname(generated.entryPath))) {
    assert.deepEqual(readFileSync(join(dirname(generated.entryPath), file)), readFileSync(join(dirname(compiled.entryPath), file)));
  }
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
