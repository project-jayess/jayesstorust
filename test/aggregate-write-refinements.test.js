import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of [
  "aggregate-write-refinements", "aggregate-branch-refinements",
  "aggregate-loop-refinements", "aggregate-loop-headers",
]) {
  test(`${probe} narrows reads after definite writes`, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const sourceOnly = join(dirname(output), "source-only");
    const generated = transpileFile(entry, sourceOnly);
    assert.equal(existsSync(join(sourceOnly, "target")), false);
    await t.test("native member reads preserve the stored aggregate representation", { skip: !cargoAvailable }, async () => {
      const built = await compileFile(entry, output);
      assert.equal(readFileSync(built.entryPath, "utf8"), readFileSync(generated.entryPath, "utf8"));
      const run = spawnSync(built.executablePath, [], { encoding: "utf8", timeout: 10000 });
      assert.ifError(run.error);
      assert.equal(run.status, 42, run.stderr);
      assert.equal(run.stdout.trim(), "42");
    });
  });
}

test("aggregate write facts require agreement and are invalidated by writes through aliases and calls", () => {
  for (const change of [
    "alias.score = null;", "reset(alias);",
    "if (true) { alias.score = null; }",
    "if (reset(alias)) {}",
    "if (true) { record.score = 42; } else { record.score = null; }",
  ]) {
    assert.throws(() => transpile(`
      function maybe(enabled) { return enabled ? 0 : null; }
      function reset(record) { record.score = null; }
      function main() {
        const record = { score: maybe(false) };
        const alias = record;
        record.score = 41;
        ${change}
        return record.score + 1;
      }
    `), /Operator operands require number values/);
  }
});

test("aggregate loop exits remain conservative across zero iterations and cleanup", () => {
  const loops = [
    "while (enabled) { record.score = 42; break; }",
    "while (true) { try { record.score = 42; break; } finally { record.score = null; } }",
    "do { record.score = 42; } while (clear(record));",
    "do { if (enabled) { continue; } record.score = 42; } while (false);",
  ];
  for (const loop of loops) {
    assert.throws(() => transpile(`
      function maybe(enabled) { return enabled ? 0 : null; }
      function clear(record) { record.score = null; return false; }
      function compute(enabled) {
        const record = { score: maybe(false) };
        ${loop}
        return record.score + 1;
      }
      function main() { return compute(false); }
    `), /Operator operands require number values/);
  }
});

test("loop headers discard facts that a later iteration could invalidate", () => {
  for (const change of [
    "alias.score = null;",
    "record = { score: maybe(false) };",
    "reset(alias);",
  ]) {
    assert.throws(() => transpile(`
      function maybe(enabled) { return enabled ? 0 : null; }
      function reset(record) { record.score = null; }
      function main() {
        var record = { score: maybe(false) };
        const alias = record;
        record.score = 42;
        var index = 0;
        while (index < record.score) {
          ${change}
          index++;
        }
        return index;
      }
    `), /Operator operands require number values/);
  }
});
