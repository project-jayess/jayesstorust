import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("infers throws through recursive calls and awaited rejections", async (t) => {
  const source = readFileSync(new URL("../custom-test/recursive-throws/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native catches use the stabilized payload types", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("diagnoses recursively expanding throw payloads", () => {
  assert.throws(() => transpile(`
    function wrap(depth) {
      if (depth < 0) { return 0; }
      if (depth === 0) { throw 42; }
      try { return wrap(depth - 1); }
      catch (reason) { throw [reason]; }
    }
    function main() { wrap(1); return 0; }
  `), /Recursive typed throws require a stable payload type/u);
});

test("reports invalid catch expressions after recursive types stabilize", () => {
  assert.throws(() => transpile(`
    function read(depth) {
      if (depth < 0) { return 0; }
      if (depth === 0) { throw 42; }
      try { return read(depth - 1); }
      catch (reason) { return reason.missing; }
    }
    function main() { return read(1); }
  `), /Property access requires an object binding/u);
});
