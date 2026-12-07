import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["timer-callbacks", "timer callbacks run in deadline order"],
  ["timer-arguments", "timer callbacks receive typed snapshots of the argument array"],
  ["timer-sleep-dispatch", "awaited sleep dispatches timers due within its deadline"],
  ["timer-async-callback", "async timer callbacks complete with their awaited results"],
]) test(description, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  await t.test("native cancellation, completion, and callback errors", { skip: !cargoAvailable }, async () => {
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
    const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
    assert.ifError(run.error);
    assert.equal(run.status, 42, run.stderr);
    assert.equal(run.stdout.trim(), "42");
  });
});

test("timer argument arrays must have a known length and match the callback", () => {
  for (const [expression, diagnostic] of [
    ["setTimeout((a) => a, 0, mutable([1]))", /require a fixed array/],
    ["setTimeout((a, b) => a, 0, [1])", /cannot accept the expected 1 arguments/],
    ["setTimeout(numberOnly, 0, [true])", /parameter types must match the argument array/],
  ]) {
    assert.throws(() => transpile(`
      import { setTimeout } from "jayess:timers";
      import { mutable } from "jayess:array";
      function main() {
        const numberOnly = (value) => value + 1;
        ${expression};
        return 0;
      }
    `), diagnostic);
  }
});

test("rejects timer callbacks with unsupported return types", () => {
  for (const callback of ["() => [42]", "work"]) {
    assert.throws(() => transpile(`
      import { setTimeout } from "jayess:timers";
      async function work() { return [42]; }
      function main() { setTimeout(${callback}, 0); return 0; }
    `), /Timer callbacks must return a scalar or null/);
  }
});
