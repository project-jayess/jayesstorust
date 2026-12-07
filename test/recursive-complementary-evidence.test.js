import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/recursive-complementary-evidence/src/main.js", import.meta.url), "utf8");

test("complementary recursive evidence requires a compatible and stable layout", () => {
  assert.throws(() => transpile(source.replace('details: { label: "ready" }', 'details: { other: "ready" }')),
    /An object pattern requires an object value/u);
  assert.throws(() => transpile(source.replace('details: { label: "base" }', 'details: { label: 7 }')),
    /An object pattern requires an object value/u);
});

test("recursive inference combines known fields from separate paths in a fixed shape", { skip: !cargoAvailable }, async (t) => {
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
