import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("await checks the enclosing body and operand", () => {
  assert.throws(() => transpile("function main() { return await 42; }"), /Await requires an async function body/u);
  assert.throws(() => transpile("async function f() { return await 42; }"), /Await requires an async task/u);
  assert.throws(() => transpile("async function f() { const g = () => await 42; return g(); }"),
    /Await requires an async function body/u);
});

test("async declarations await typed tasks and propagate failures", { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL("../custom-test/async-await/src/main.js", import.meta.url), "utf8");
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
