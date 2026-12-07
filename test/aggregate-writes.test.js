import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["aggregate-writes", "mixed-values"]) {
  test(`transpiles and executes ${probe}`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const { entryPath, executablePath } = await compileFile(entry, output);
    assert.equal(readFileSync(entryPath, "utf8"), transpile(source));
    const run = spawnSync(executablePath, [], { encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.stdout.trim(), "42");
    assert.equal(run.status, 42);
  });
}

test("rejects unsafe member targets and reports out-of-range dynamic writes", async (t) => {
  assert.throws(() => transpile("const a = [1]; [a[0]] = [true];"), /Assignments to this field require number/u);
  assert.throws(() => transpile("const o = { f: function() { return 1; } }; [o.f] = [o.f];"), /may create an ownership cycle/u);
  if (!cargoAvailable) return;
  const { entry, output } = fixture(t, "function main() { const a = [1]; const i = 5; a[i] = 2; return 0; }");
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Jayess assignment requires an existing array index or object field/u);
});

test("conditional and mixed return paths preserve branch laziness and reference identity", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    var evaluations = 0;
    function unexpected() { evaluations = evaluations + 1; return false; }
    function read(object, useObject) {
      if (useObject) { return object; }
      return "missing";
    }
    function main() {
      const a = { count: 42 };
      const b = read(a, true);
      const c = true ? b : unexpected();
      const d = read(a, false);
      if (b === c && c === a && d === "missing" && evaluations === 0) { return 42; }
      return 0;
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});
