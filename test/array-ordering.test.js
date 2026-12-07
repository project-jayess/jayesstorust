import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("array ordering checks text formatting and comparator result types", () => {
  const source = (call) => `
    import { join, sort } from "jayess:array";
    function main() { ${call}; return 0; }
  `;
  assert.throws(() => transpile(source("join([{ score: 42 }])")), /array\.join requires string, number, boolean, or null elements/u);
  assert.throws(() => transpile(source("sort([{ score: 42 }])")), /array\.sort requires string, number, boolean, or null elements/u);
  assert.throws(() => transpile(source("sort([1], (left, right) => left < right)")), /Array sort comparators require number values/u);
});

test("array ordering formats scalars and stably sorts snapshots", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/array-ordering/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
