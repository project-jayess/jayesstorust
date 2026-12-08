import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("stored callbacks retain live containers across scope exit", async (t) => {
  const source = readFileSync(new URL("../custom-test/live-container-captures/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  const rust = readFileSync(generated.entryPath, "utf8");
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(rust, transpile(source));

  await t.test("native callbacks see live mutations and retain identity", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), rust);
    assert.deepEqual(readFileSync(compiled.manifestPath), readFileSync(generated.manifestPath));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("rejects a callback whose captures reach its destination indirectly", () => {
  assert.throws(() => transpile(`
    import * as array from "jayess:array";
    import * as object from "jayess:object";
    function main() {
      const handlers = object.mutable({ run: () => 0 });
      const relay = array.mutable([() => object.get(handlers, "run")?.() ?? 0]);
      object.set(handlers, "run", () => array.get(relay, 0)?.() ?? 0);
      return 0;
    }
  `), /Mutable object writes require.*live capture depth 2/u);
});

test("a captured binding cannot be redirected to a container with a wider slot bound", () => {
  assert.throws(() => transpile(`
    import * as array from "jayess:array";
    function main() {
      var jobs = array.mutable([() => 0]);
      jobs = array.mutable([() => array.length(jobs)]);
      return 0;
    }
  `), /Assignments to this binding require.*live capture depth 1/u);
});

test("reading a callback from a wider slot preserves its capture bound", () => {
  assert.throws(() => transpile(`
    import { mutable, push, length, get } from "jayess:array";
    function main() {
      const jobs = mutable([() => 0]);
      const stored = mutable([() => length(jobs), () => 0]);
      const callback = get(stored, 0);
      if (callback !== null) { push(jobs, callback); }
      return 0;
    }
  `), /Resizable array writes require.*live capture depth 1/u);
});
