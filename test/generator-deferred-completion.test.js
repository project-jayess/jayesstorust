import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator completion retains deferred captures and callback-based tasks", async (t) => {
  const probe = new URL("../custom-test/generator-deferred-completion/src/main.js", import.meta.url);
  const source = readFileSync(probe, "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));

  await t.test("captures are still live when the returned task runs", { skip: !cargoAvailable }, async () => {
    const built = await compileFile(entry, output);
    for (const key of ["entryPath", "manifestPath"]) {
      assert.deepEqual(readFileSync(built[key]), readFileSync(generated[key]));
    }
    const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("task composition cannot retain a callback that captures a general generator", () => {
  for (const expression of ["retry(run, 2)", "finallyDo(resolved(42), run)", "catchError(rejected(0), reason => run())"]) {
    assert.throws(() => transpile(`
      import { catchError, finallyDo, rejected, resolved, retry } from "jayess:async";
      import { completion, next } from "jayess:iterator";
      function* values() { yield 42; }
      function main() {
        const cursor = values();
        const run = () => { next(cursor); return 42; };
        completion(cursor, ${expression});
      }
    `), /cycle-safe async task/u, expression);
  }
});

test("recovering a rejection cannot erase a retained writable task slot", () => {
  assert.throws(() => transpile(`
    import { catchError, rejected, resolved } from "jayess:async";
    function check(flag) {
      const record = { task: resolved(flag ? 0 : null) };
      const recovery = catchError(rejected(record), reason => 42);
      record.task = recovery;
    }
    function main() { check(true); }
  `), /Assignments to this field require async task returning number or null with cycle-safe storage/u);
});

test("combining compatible async callables drops the proof if either can carry an unsafe capture", () => {
  assert.throws(() => transpile(`
    import { completion, next } from "jayess:iterator";
    function* values() { yield 42; }
    function check(flag) {
      const cursor = values();
      const simple = async () => 42;
      const readsCursor = async () => { next(cursor); return 42; };
      const selected = flag ? simple : readsCursor;
      completion(cursor, selected());
    }
    function main() { check(true); }
  `), /cycle-safe async task/u);
});
