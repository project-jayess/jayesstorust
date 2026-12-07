import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("yield initializers enforce binding initialization and delegation syntax", () => {
  assert.throws(() => transpile(`
    function main() {
      const value = 42;
      const generator = function* () { const value = yield value; };
      generator();
      return 0;
    }
  `), /Cannot use 'value' before its declaration/u);
  assert.throws(() => transpile("function* values() { const chosen = yield* [42]; }"),
    /Use yield\* as a generator statement or return value/u);
});

test("direct yield expressions resume initializers, assignments, and returns", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-yield-values/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  const compiled = await compileFile(entry, output);
  assert.equal(readFileSync(generated.entryPath, "utf8"), readFileSync(compiled.entryPath, "utf8"));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8" });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr);
  assert.equal(run.stdout.trim(), "42");
});
