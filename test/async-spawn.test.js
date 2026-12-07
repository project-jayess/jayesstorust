import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("async spawning checks worker result and module state", () => {
  const source = 'import { spawn } from "jayess:async"; function main() { spawn(worker, []); return 0; }';
  assert.throws(() => transpile(`${source} function worker() { return 1; }`), /requires a task-returning function/u);
  assert.throws(() => transpile(`${source} const shared = { value: 1 }; async function worker() { return shared.value; }`),
    /Worker functions cannot access module state/u);
});

test("native async workers run concurrently and propagate errors through tasks", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/async-spawn/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  const rust = readFileSync(compiled.entryPath, "utf8");
  assert.equal(readFileSync(generated.entryPath, "utf8"), rust);
  assert.equal(transpile(source), rust);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 12000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
