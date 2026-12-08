import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator catches preserve function and storage boundaries", () => {
  assert.throws(() => transpile(`
    function* values() {
      const fail = () => { throw 42; };
      yield fail();
    }
    function main() { values(); return 0; }
  `), /Non-string throws require a local catch/u);
  assert.throws(() => transpile(`
    function* cursor() { yield 42; }
    function* values(item) { try { throw item; } catch { yield 1; } }
    function main() { values(cursor()); return 0; }
  `), /generator catches require cycle-safe storage/u);
});

test("generator catches retain typed rethrows through yielding cleanup", async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-local-exceptions/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native rethrows preserve identity and cleanup can replace the payload", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
