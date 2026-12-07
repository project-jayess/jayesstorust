import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("lists sorted entry names and changes paths only at runtime", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/filesystem-directory/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const cwd = dirname(output);
  const directory = join(cwd, "docs");
  const sourceOnly = join(cwd, "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  assert.equal(existsSync(directory), false);
  const run = spawnSync(compiled.executablePath, [], { cwd, encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/u), ["a.txt", "nested"]);
  assert.equal(run.stderr, "");
  assert.deepEqual(readdirSync(directory), ["nested"]);
});
