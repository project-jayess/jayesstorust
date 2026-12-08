import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("completion retains one-shot tasks and their typed rejections", async (t) => {
  const probe = new URL("../custom-test/generator-task-completion/src/main.js", import.meta.url);
  const { entry, output } = fixture(t, readFileSync(probe, "utf8"));
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);

  await t.test("native aliases still share one settlement", { skip: !cargoAvailable }, async () => {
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

test("task storage guarantees require every possible retained value to be safe", () => {
  for (const example of ["flag ? ready : deferred", "flag ? deferred : ready",
    "ready || deferred", "resolved(deferred)", "all([ready, deferred])"]) {
    assert.throws(() => transpile(`
      import { all, resolved } from "jayess:async";
      import { completion, next } from "jayess:iterator";
      function* keep() { yield 0; }
      async function runLater(cursor) { next(cursor); return 42; }
      function check(flag) {
        const ready = resolved(42);
        const deferred = runLater(keep());
        completion(keep(), ${example});
      }
      function main() { check(true); }
    `), /cycle-safe async task/u, example);
  }
});

test("a task field cannot gain a deferred task capturing the same field", () => {
  assert.throws(() => transpile(`
    import { resolved, waitSync } from "jayess:async";
    function main() {
      const record = { task: resolved(42) };
      const deferred = async () => waitSync(record.task);
      record.task = deferred();
    }
  `), /Assignments to this field require async task returning number with cycle-safe storage/u);
});
