import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("optional member calls use the callable and null checks", () => {
  assert.doesNotThrow(() => transpile("const record = {}; function main() { return record?.missing() ?? 42; }"));
  assert.throws(() => transpile("const record = { score: 42 }; record?.score();"), /Optional calls require a function or null/u);
});

test("optional member calls save a selected callable across generator yields", async (t) => {
  const probe = new URL("../custom-test/optional-member-calls/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  await t.test("the executable checks a class receiver, suspended keys, and skipped arguments", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
