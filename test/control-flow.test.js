import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["for-do-loops", "switch", "iteration"]) {
  test(`transpiles and runs ${probe}`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const sourceOnly = transpileFile(entry, `${output}-source`);
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(sourceOnly.entryPath, "utf8"), transpile(source));
    assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.stdout.trim(), "42");
    assert.equal(run.status, 42);
  });
}

test("checks the loop scope, case labels, and control-transfer targets", () => {
  assert.throws(() => transpile("function main() { for (var i = 0; i < 2; i++) {} return i; }"), /Unknown binding 'i'/u);
  assert.throws(() => transpile("switch (1) { case 1 + 1: break; }"), /requires a literal label/u);
  assert.throws(() => transpile("switch (1) { default: break; default: break; }"), /only one default/u);
  assert.throws(() => transpile("switch (1) { default: continue; }"), /requires an enclosing loop/u);
  assert.throws(() => transpile("for (;;) { const f = () => { break; }; break; }"), /requires an enclosing loop/u);
});

test("iterable loops evaluate the source once and observe writes to later array slots", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    var calls = 0;
    const values = [20, 0];
    function source() { calls++; return values; }
    function main() {
      var total = 0;
      for (const value of source()) {
        total = total + value;
        values[1] = 21;
        {
          const value = 0;
          total = total + value;
        }
      }
      return total + calls;
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("escaping closures retain a fresh binding per iteration", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    var first = () => 0;
    var second = () => 0;
    function main() {
      for (var value of [19, 21]) {
        value++;
        if (value === 20) { first = () => value; }
        else { second = () => value; }
      }
      return first() + second();
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("distinguishes a guaranteed return from a local break", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    function stop() { do { return 42; } while (true); }
    function main() {
      switch (0) { default: break; return "unreachable"; }
      return stop();
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});
