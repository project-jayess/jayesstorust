import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("call spread checks fixed shape and expanded arity", () => {
  assert.throws(() => transpile("function f(x) { return x; } function main() { return f(...42); }"),
    /Call spread requires a fixed array/u);
  assert.throws(() => transpile("function main() { const f = (x = 0) => x; return f(...[1, 2]); }"),
    /expects 1 arguments, got 2/u);
});

test("call spread snapshots slots in order and preserves optional-call laziness", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/call-spread/src/main.js", import.meta.url), "utf8");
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
