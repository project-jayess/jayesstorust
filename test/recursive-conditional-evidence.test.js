import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/recursive-conditional-evidence/src/main.js", import.meta.url), "utf8");

test("conditional evidence preserves layout and the checker validates replayed values", () => {
  const differentKeys = source.replace('details: { label: "ready" }', 'details: { other: "ready" }');
  assert.throws(() => transpile(differentKeys), /An object pattern requires an object value/u);

  const conflictingBase = source.replace('details: { label: "base" }', 'details: { label: 7 }');
  assert.throws(() => transpile(conflictingBase), /An object pattern requires an object value/u);
});

test("conditional branches supply complementary fields inside a recursive return shape", { skip: !cargoAvailable }, async (t) => {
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
