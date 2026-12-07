import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("callable defaults infer call results in their declaration scope", { skip: !cargoAvailable }, async (t) => {
  const source = (name) => readFileSync(new URL(`../custom-test/callable-module-defaults/src/${name}`, import.meta.url), "utf8");
  const { entry, output, write } = fixture(t, source("main.js"));
  write("defaults.js", source("defaults.js"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  for (const path of ["main.rs", "jayess_module_1.rs"]) {
    assert.equal(
      readFileSync(join(dirname(generated.entryPath), path), "utf8"),
      readFileSync(join(dirname(compiled.entryPath), path), "utf8"),
    );
  }
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
