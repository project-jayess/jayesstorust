import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("worker task controls require a task with typed control arguments", () => {
  const source = (expression) => `
    import { resolved, timeout, withCancellation } from "jayess:async";
    function main() { ${expression}; return 0; }
  `;
  assert.throws(() => transpile(source("timeout(0, 1)")), /async\.timeout requires an async task/u);
  assert.throws(() => transpile(source('timeout(resolved(0), "soon")')), /require number/u);
  assert.throws(() => transpile(source("withCancellation(resolved(0), 1)")), /require cancellationToken/u);
});

test("worker task controls preserve the first outcome and dispatch timers", async (t) => {
  const source = readFileSync(new URL("../custom-test/async-worker-controls/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native deadline, cancellation, and worker outcomes", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 12000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
