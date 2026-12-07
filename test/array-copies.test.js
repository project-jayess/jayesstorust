import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("array copies diagnose invalid sources and slice bounds during transpilation", () => {
  const source = (expression) => `
    import { concat, slice } from "jayess:array";
    function main() { ${expression}; return 0; }
  `;
  assert.throws(() => transpile(source('concat([], "text")')),
    /array\.concat requires an array or immutable sequence/u);
  assert.throws(() => transpile(source('slice([], 0, "1")')),
    /Array slice bounds require number values/u);
});

test("array copies snapshot slots after argument evaluation and preserve item identity", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/array-copies/src/main.js", import.meta.url), "utf8");
  const { entry, output } = fixture(t, source);
  const sourceOnly = join(dirname(output), "source-only");
  const generated = transpileFile(entry, sourceOnly);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.equal(readFileSync(generated.entryPath, "utf8"), transpile(source));
  const compiled = await compileFile(entry, output);
  assert.deepEqual(readFileSync(generated.entryPath), readFileSync(compiled.entryPath));
  const run = spawnSync(compiled.executablePath, [], { encoding: "utf8", timeout: 10000 });
  assert.ifError(run.error);
  assert.equal(run.status, 42, run.stderr || run.stdout);
  assert.equal(run.stdout.trim(), "42");
});
