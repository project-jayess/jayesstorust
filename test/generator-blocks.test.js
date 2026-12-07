import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("generator block bindings remain local to the block", () => {
  assert.throws(() => transpile(`
    function* values() {
      { const hidden = 1; yield hidden; }
      yield hidden;
    }
    function main() {
      for (const value of values()) {}
      return 0;
    }
  `), /Unknown binding 'hidden'/u);
});

test("generator blocks preserve lexical state across suspension", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/generator-blocks/src/main.js", import.meta.url), "utf8");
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
