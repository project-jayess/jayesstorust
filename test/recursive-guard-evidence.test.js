import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/recursive-guard-evidence/src/main.js", import.meta.url), "utf8");

test("recursive guard evidence does not survive a possible rebinding", () => {
  const changed = source.replace("return previous.tail;", "previous = null; return previous.tail;");
  assert.throws(() => transpile(changed), /Property access requires an object binding/u);
});

test("a ternary guard must rule out null on every path to the selected arm", () => {
  const changed = source.replace("enabled && !(previous === null)", "enabled || !(previous === null)");
  assert.throws(() => transpile(changed), /Property access requires an object binding/u);
});

test("recursive inference uses null guards inside helper calls", async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native helpers preserve fallback and guarded field types", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
