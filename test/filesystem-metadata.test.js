import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("emits and runs filesystem metadata and copy operations", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-metadata/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(join(cwd, "samples")), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "2");
  assert.equal(run.stderr, "");
  assert.deepEqual(readFileSync(join(cwd, "samples", "to.txt")), Buffer.from("é"));
});
