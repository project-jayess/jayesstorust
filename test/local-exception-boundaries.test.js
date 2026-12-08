import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const options = { skip: !cargoAvailable };

test("a worker in an imported module catches its own local exception", options, async (t) => {
  const { entry, output, write } = fixture(t, `
    import { join, spawn } from "jayess:thread";
    import { score } from "./worker.js";
    function main() { return join(spawn(score, [])); }
  `);
  write("worker.js", `
    export function score() {
      const payload = { code: 42 };
      try { throw payload; }
      catch (value) { return value === payload ? payload.code : 1; }
    }
  `);
  const generated = transpileFile(entry, join(dirname(output), "source-only"));
  assert.match(readFileSync(generated.entryPath, "utf8"), /struct JayessLocalThrow/u);
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(compiled.entryPath), readFileSync(generated.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
});

test("a typed catch passes through unrelated Rust panics", options, async (t) => {
  const { entry, output } = fixture(t, `
    import { sleep } from "jayess:thread";
    function stop(typed) {
      try {
        if (typed) { throw [42]; }
        sleep(-1);
      } catch { return 42; }
      return 0;
    }
    function main() { return stop(false); }
  `);
  const compiled = await compileFile(entry, output);
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.notEqual(run.status, 0);
  assert.notEqual(run.status, 42);
  assert.match(run.stderr, /panicked/u);
});
