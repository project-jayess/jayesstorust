import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("timer-only task selection emits the timer queue and keeps the worker launcher optional", () => {
  const rust = transpile(`
    import { delay, race, waitSync } from "jayess:async";
    function main() { return waitSync(race([delay(42, 5)])); }
  `);
  assert.match(rust, /fn jayess_receive_scheduled</u);
  assert.doesNotMatch(rust, /struct JayessWorker</u);
});

test("races and controls settle ready tasks and scheduled delays", async (t) => {
  const probe = new URL("../custom-test/async-scheduled-tasks/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native outcomes preserve types, aliases, and timer deadlines", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr || run.stdout);
    assert.equal(run.stdout.trim(), "42");
  });
});
