import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { compileFile, transpile, transpileFile } from "jayesstorust";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("yield requires the supported generator context", () => {
  assert.throws(() => transpile("function main() { yield 42; }"), /direct statement in a generator/u);
  assert.throws(() => transpile("function* items() { yield\n42; }"), /same line as 'yield'/u);
  assert.throws(() => transpile("function* items() { yield\n* [42]; }"), /same line as 'yield'/u);
  assert.throws(() => transpile("function* items() { yield*; }"), /Expected an expression/u);
});

for (const [probe, description] of [
  ["generator-yields", "native generator yields are lazy and stop after a failure"],
  ["generator-bare-yield", "a bare yield produces null before iterator exhaustion"],
]) test(description, { skip: !cargoAvailable }, async (t) => {
  const source = readFileSync(new URL(`../custom-test/${probe}/src/main.js`, import.meta.url), "utf8");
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
