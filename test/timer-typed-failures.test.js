import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("timer completion preserves typed failures across queue drivers", async (t) => {
  const probe = new URL("../custom-test/timer-typed-failures/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOutput = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOutput);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOutput, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native timer failures retain identity and stop the timer", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    assert.equal(readFileSync(built.entryPath, "utf8"), rust);
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
