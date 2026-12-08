import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = (name) => readFileSync(new URL(`../custom-test/recursive-imported-callables/src/${name}`, import.meta.url), "utf8");

test("checking an imported callable still validates the argument after inference", (t) => {
  const input = source("main.js").replace("steps.advance(previous?.score ?? 39)", "steps.advance(previous?.label ?? 39)");
  const { entry, output, write } = fixture(t, input);
  write("steps.js", source("steps.js"));
  assert.throws(() => transpileFile(entry, output), /Function arguments require number values/u);
});

test("imported callable signatures seed recursion and the calls read live bindings", async (t) => {
  const { entry, output, write } = fixture(t, source("main.js"));
  write("steps.js", source("steps.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native named and namespace calls retain the inferred record shape", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    const project = ({ entryPath, manifestPath }) => [readFileSync(manifestPath), ...readdirSync(dirname(entryPath)).sort()
      .map((file) => [file, readFileSync(join(dirname(entryPath), file))])];
    assert.deepEqual(project(compiled), project(generated));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
