import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["generator-loop-transfers", "generator transfers target the nearest loop and wait for cleanup"],
  ["generator-labels", "labeled generator transfers target outer loops and switches after cleanup"],
  ["generator-block-labels", "generator breaks exit labeled blocks after yielding cleanup"],
  ["generator-statement-labels", "generator breaks exit labeled conditionals and try statements"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});

test("generator labels reject invalid targets and scope crossings", () => {
  for (const [body, diagnostic] of [
    ["while (true) { break missing; }", /Unknown generator label 'missing'/],
    ["outer: while (true) { outer: while (true) { break; } }", /Duplicate generator label 'outer'/],
    ["choice: switch (1) { case 1: continue choice; }", /must target a loop/],
    ["outer: { continue outer; }", /must target a loop/],
    ["outer: { break; }", /requires an enclosing loop or switch/],
    ["outer: const value = 1;", /requires braces/],
    ["outer: { break outer; } break outer;", /Unknown generator label 'outer'/],
    ["outer: while (true) { break; } break outer;", /Unknown generator label 'outer'/],
  ]) {
    assert.throws(() => transpile(`function* values() { ${body} }`), diagnostic);
  }
});
