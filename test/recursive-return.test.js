import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const [probe, description] of [
  ["recursive-return", "conditional, non-tail, and mutually recursive scalar results"],
  ["recursive-aggregate", "non-tail and mutually recursive fixed aggregate results"],
  ["recursive-derived-shape", "stable nullable record and mixed scalar results derived from recursive calls"],
  ["recursive-field-inference", "recursive record fields that stabilize over several inference passes"],
  ["recursive-conditional-fields", "recursive aggregate fields with conditional base cases"],
  ["recursive-async-return", "recursive and mutually recursive awaited results"],
  ["recursive-logical-return", "recursive results seeded by short-circuit operands"],
  ["recursive-coalesce-return", "recursive records seeded by a nullable coalescing operand"],
  ["recursive-callable-return", "recursive records containing a named callable with an aggregate result"],
  ["recursive-container-shape", "recursive dynamic containers and records with native handles"],
  ["recursive-helper-evidence", "a record inferred through a helper with a recursive callback argument"],
]) test(`compiles ${description}`, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const generated = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const result = spawnSync(generated.executablePath, [], { encoding: "utf8" });
  assert.ifError(result.error);
  assert.equal(result.status, 42, result.stderr);
  assert.equal(result.stdout.trim(), "42");
});

test("checks helper field reads against the inferred recursive callback result", () => {
  const source = readFileSync(new URL("../custom-test/recursive-helper-evidence/src/main.js", import.meta.url), "utf8");
  assert.throws(() => transpile(source.replace("previous.score", "previous.missing")), /Unknown object field 'missing'/u);
});

test("rejects a recursive result whose record shape keeps growing under replay", () => {
  assert.throws(() => transpile(`
    function read(n) {
      if (n === 0) { return "base"; }
      const result = read(n - 1);
      return { result: result };
    }
    function main() { read(2); return 0; }
  `), /Recursive return inference requires a stable result type/u);
});

test("rejects tail recursion without a non-recursive result", () => {
  assert.throws(() => transpile("function repeat(n) { return repeat(n); } function main() { return repeat(1); }"),
    /without a non-recursive return path/u);
  assert.throws(() => transpile("function repeat(n) { return n ? repeat(n - 1) : repeat(n); } function main() { return repeat(1); }"),
    /without a non-recursive return path/u);
});
