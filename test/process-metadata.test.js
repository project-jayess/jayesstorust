import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("reads native process metadata and exits with the requested status", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/process-metadata/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const cwd = dirname(output);
  for (const [args, env] of [
    [["probe"], { JAYESS_PROCESS_PROBE: "ready" }],
    [[], { JAYESS_PROCESS_PROBE: "" }],
    [[], {}],
  ]) {
    const run = spawnSync(compiled.executablePath, args, { cwd, env, encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
    assert.equal(run.stderr, "");
  }
});
