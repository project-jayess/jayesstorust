import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const name of ["typed-function-throws", "thread-typed-throws"]) {
  test(`${name} works in source-only and native modes`, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${name}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly);
    const rust = readFileSync(generated.entryPath, "utf8");
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    assert.equal(rust, transpile(source));

    await t.test("native executable", { skip: !cargoAvailable }, async () => {
      const compiled = await compileFile(entry, output);
      assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
      assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
      const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
      assert.ifError(run.error);
      assert.equal(run.status, 42, run.stderr);
      assert.equal(run.stdout.trim(), "42");
      assert.equal(run.stderr, "");
    });
  });
}

test("rejects untransferable values thrown from a worker", () => {
  assert.throws(() => transpile(`
    import { spawn } from "jayess:thread";
    function fail() { throw () => 42; }
    function main() { spawn(fail, []); return 0; }
  `), /thread\.spawn requires a transferable worker exception/u);
});

test("diagnoses typed throws at unchecked callback boundaries", () => {
  assert.throws(() => transpile(`
    import { setTimeout } from "jayess:timers";
    function main() { setTimeout(() => { throw 42; }, 0); return 0; }
  `), /requires callbacks that catch non-string throws/u);
});

test("an uncaught typed throw reports its value and exits with status 1", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, "function main() { throw 42; }");
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 1);
  assert.equal(run.stderr.trim(), "Uncaught Jayess exception: 42");
});
