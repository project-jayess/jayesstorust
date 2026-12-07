import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const source = readFileSync(new URL("../custom-test/catch-without-binding/src/main.js", import.meta.url), "utf8");

test("ordinary and generator catch handlers can omit the error binding", async (t) => {
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  await t.test("native handlers recover and run yielding cleanup", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});
