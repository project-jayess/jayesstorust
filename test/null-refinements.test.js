import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("narrows nullable bindings through guards, assignments, and branch joins", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/null-refinements/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
  assert.equal(run.stderr, "");
});

test("keeps nullable types when writes can invalidate a branch guard", () => {
  for (const source of [
    "if (value !== null) { value = null; return value + 2; }",
    "const reset = () => { value = null; }; if (value !== null) { reset(); return value + 2; }",
    "if (value === null) { return 0; } value = null; return value + 2;",
    "if (value === null) { return 0; } if (true) { value = null; } return value + 2;",
    "if (true) { value = 40; } else { value = null; } return value + 2;",
    "value = 40; value = true ? 40 : null; return value + 2;",
  ]) {
    assert.throws(() => transpile(`
      function main() {
        var value = true ? 40 : null;
        ${source}
        return 0;
      }
    `), /Operator operands require number/u);
  }
});

test("requires a null fact on every path through a compound guard", () => {
  for (const condition of ["value !== null || true", "value === null && value > 0"]) {
    assert.throws(() => transpile(`
      function main() {
        const value = true ? 40 : null;
        if (${condition}) { return value + 2; }
        return 0;
      }
    `), /Operator operands require number/u);
  }
});
