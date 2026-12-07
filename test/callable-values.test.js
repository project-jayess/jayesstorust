import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["callable-values", "optional-chaining"]) {
  test(`transpiles and runs ${probe}`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const { executablePath, entryPath } = await compileFile(entry, output);
    assert.equal(readFileSync(entryPath, "utf8"), transpile(source));
    const run = spawnSync(executablePath, [], { encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.stdout.trim(), "42");
    assert.equal(run.status, 42);
  });
}

test("retains and invokes named function values imported through aliases", { skip: !cargoAvailable }, async (t) => {
  const { entry, output, write } = fixture(t, `
    import { score, score as alias } from "./score.js";
    function pass(value) { return value; }
    function main() {
      const first = pass(score);
      const second = pass(alias);
      return first === second ? first(6) : 0;
    }
  `);
  write("score.js", "export function score(value) { return value * 7; }");
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});

test("diagnoses unsupported callable signatures and optional assignment targets", () => {
  assert.throws(() => transpile("function score(x = score()) { return x; } const callable = score;"),
    /Cannot infer callable parameter default without an expected signature/u);
  assert.throws(() => transpile("const scalar = 1; scalar?.();"), /Optional calls require a function or null/u);
  assert.throws(() => transpile("const object = { a: 1 }; object?.a = 2;"), /Expected an assignment or direct call/u);
});

test("bare returns and implicit completion share the null type", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    function read(include) {
      if (include) { return 42; }
    }
    function empty() { return; }
    function main() {
      const missing = read(false);
      return missing === empty() ? read(true) ?? 0 : 0;
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath);
  assert.ifError(run.error);
  assert.equal(run.status, 42);
});
