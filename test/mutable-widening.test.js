import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { compileFile, transpile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

for (const probe of ["mutable-widening", "call-result-widening"]) {
  test(`transpiles and runs ${probe} with inferred scalar storage`, { skip: !cargoAvailable }, async (t) => {
    const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
    const { entry, output } = fixture(t, source);
    const compiled = await compileFile(entry, output);
    assert.equal(readFileSync(compiled.entryPath, "utf8"), transpile(source));
    const result = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
    assert.ifError(result.error);
    assert.equal(result.status, 42, result.stderr);
    assert.equal(result.stdout.trim(), "42");
  });
}

test("does not use a shadowed namespace signature for widening", () => {
  assert.doesNotThrow(() => transpile(`
    import * as math from "jayess:math";
    function main() {
      const math = { round: (value) => value === 42 ? "ready" : "pending" };
      var value = false;
      value = math.round(42);
      return 0;
    }
  `));
});

test("resolves cyclic alias constraints with an initial scalar seed", () => {
  const rust = transpile(`
    function main() {
      var left = null;
      var right = 42;
      left = right;
      right = left;
      return left ?? 0;
    }
  `);
  assert.match(rust, /Some\(/u);
});
