import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("workqueue checks job fields before lowering", () => {
  assert.throws(() => transpile(`
    import { runAll } from "jayess:workqueue";
    function main() { runAll([{ args: [] }]); return 0; }
  `), /requires callback and args fields/u);
});

test("workqueue spawns and joins typed native batches in order", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/workqueue/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.doesNotMatch(readFileSync(generated.manifestPath, "utf8"), /\[dependencies\]/u);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
