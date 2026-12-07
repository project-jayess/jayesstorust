import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("array helpers check callback signatures and accumulator types", () => {
  const source = (call) => `
    import { map, reduce, some } from "jayess:array";
    function main() { ${call}; return 0; }
  `;
  assert.throws(() => transpile(source("some([1], 42)")), /array\.some requires a callback/u);
  assert.throws(() => transpile(source("map([1], (a, b, c, d) => d)")), /Callback cannot accept the expected 3 arguments/u);
  assert.throws(() => transpile(source('reduce([1], (sum, value) => "bad", 0)')),
    /array\.reduce callback must return the accumulator type/u);
});

test("array callbacks traverse snapshots and retain source aliases", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/array-callbacks/src/main.js", import.meta.url), "utf8");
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
