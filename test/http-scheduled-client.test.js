import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("HTTP request waits let scheduled handlers stream replies and cancel requests", async (t) => {
  const source = readFileSync(new URL("../custom-test/http-scheduled-client/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native loopback server and client share the timer queue", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
