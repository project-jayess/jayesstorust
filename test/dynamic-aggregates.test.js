import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["dynamic-rest", "heterogeneous-writes"]) {
  test(`transpiles and executes ${probe}`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const result = await compileFile(entry, output);
    assert.equal(readFileSync(result.entryPath, "utf8"), transpile(source));
    const run = spawnSync(result.executablePath, [], { encoding: "utf8" });
    assert.ifError(run.error);
    assert.equal(run.stdout.trim(), "42");
    assert.equal(run.status, 42);
  });
}

test("rejects a runtime type mismatch at the selected heterogeneous slot", { skip: !cargoAvailable }, async (t) => {
  const { entry, output } = fixture(t, `
    function main() {
      const values = [0, "text"];
      const index = 0;
      values[index] = "wrong";
      return 42;
    }
  `);
  const { executablePath } = await compileFile(entry, output);
  const run = spawnSync(executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Jayess assignment value does not match the selected slot type/u);
});
