import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("resolves and compares native paths without requiring them to exist", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/path-resolution/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const rust = transpile(source);
  assert.equal(readFileSync(generated.entryPath, "utf8"), rust);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), join("..", "tests", "probe.js"));
  assert.equal(run.stderr, "");
  assert.equal(existsSync(join(cwd, "project")), false);
});
