import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("narrows nullable locals when condition and break exits agree", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/loop-null-refinements/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("keeps the nullable type when break can bypass the condition", () => {
  assert.throws(() => transpile(`
    function main() {
      const value = true ? null : 40;
      while (value === null) { break; }
      return value + 2;
    }
  `), /Operator operands require number/u);
});

test("does not carry pre-cleanup break facts across finally", () => {
  assert.throws(() => transpile(`
    function main() {
      var value = true ? null : 40;
      while (value === null) {
        try { value = 40; break; }
        finally { value = null; }
      }
      return value + 2;
    }
  `), /Operator operands require number/u);
});
