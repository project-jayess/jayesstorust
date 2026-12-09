import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("chained member access uses the types of expression results", () => {
  assert.doesNotThrow(() => transpile(`
    function rows() { return [{ value: 42 }]; }
    function main() { return rows()[0].value; }
  `));
  assert.throws(() => transpile("function main() { return (42)[0]; }"), /Indexed access requires/u);
});

test("a generator saves a chained receiver before its subscript yields", async (t) => {
  const probe = new URL("../custom-test/postfix-receivers/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  await t.test("the native probe reads the saved receiver exactly once", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
