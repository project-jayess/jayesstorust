import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator local declarations are checked in the generator scope", () => {
  assert.throws(() => transpile("function* items(n) { const n = 0; yield n; }"), /Duplicate binding 'n'/u);
  assert.throws(() => transpile("function* items() { const n = 0; yield n; const n = 1; yield n; }"),
    /Duplicate binding 'n'/u);
  assert.throws(() => transpile("function* items() { yield n; const n = 1; yield n; }"), /Unknown.*n/u);
});

test("native generators carry lazy local state through suspension", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-local-state/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
