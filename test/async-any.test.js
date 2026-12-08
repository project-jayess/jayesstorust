import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("any checks the input collection and its task slots", () => {
  const source = (expression) => `
    import { any, resolved } from "jayess:async";
    function main() { any(${expression}); return 0; }
  `;
  assert.throws(() => transpile(source("resolved(42)")), /async\.any requires a fixed array or immutable sequence/u);
  assert.throws(() => transpile(source("[resolved(42), null]")), /async\.any requires an async task in every slot/u);
});

test("any selects a success and retains ordered reasons if every input rejects", async (t) => {
  const source = readFileSync(new URL("../custom-test/async-any/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native settlement preserves typed reasons and handles empty or duplicated inputs", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
