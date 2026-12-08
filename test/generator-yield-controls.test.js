import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, label] of [
  ["generator-yield-controls", "suspend before selecting a branch or arm"],
  ["generator-yield-loop-tests", "suspend loop tests after the appropriate transfers"],
  ["generator-yield-loop-headers", "suspend loop initializers and updates with the correct scope"],
  ["generator-yield-operands", "resume enclosing expressions and preserve loop transfer order"],
]) test(`generator control operands ${label}`, { skip: !cargoAvailable }, async (t) => {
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

test("yield in a loop header keeps the initializer binding pending", () => {
  assert.throws(() => transpile(`
    function* values() { for (var index = yield index; false;) {} }
    function main() { values(); return 0; }
  `), /Cannot use 'index' before its declaration/u);
});

test("generator control operands diagnose delegated yields", () => {
  for (const statement of ["if (yield* [1]) yield 2;", "switch (yield* [1]) {}", "while (yield* [1]) {}"]) {
    assert.throws(() => transpile(`function* values() { ${statement} }`), /Use yield\* as a generator statement or return value/u);
  }
  assert.throws(() => transpile("function* values() { return (yield* [1]) ?? 42; }"),
    /A delegated yield must be the entire return value/u);
});

test("a short-circuit test checks the types of its resumed operands", () => {
  assert.throws(() => transpile(`
    function* values() { if (((yield true) ?? true) && ((yield 1) ?? 1)) yield 2; }
    function main() { values(); return 0; }
  `), /Logical operand types/u);
});
